import os
import sys

# Tự động cài đặt thư viện nếu máy chưa có
try:
    import fastapi
    import uvicorn
    import sqlalchemy
    import passlib
    import jose
    import python_multipart
except ImportError:
    print("Đang tự động cài đặt các thư viện cần thiết...")
    os.system(f'"{sys.executable}" -m pip install -r requirements.txt')
    # Force reload of current script to use new modules
    os.execv(sys.executable, ['python'] + sys.argv)

from fastapi import FastAPI, Request
from pathlib import Path
from fastapi.responses import HTMLResponse
from fastapi.templating import Jinja2Templates
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from backend.api import router as api_router
import sys
import os
app = FastAPI(title="ERS System")
BASE_DIR = Path(__file__).resolve().parent
VERSION_FILE = BASE_DIR / "VERSION"


def get_app_version():
    try:
        return VERSION_FILE.read_text(encoding="utf-8").strip() or "1.0.0"
    except FileNotFoundError:
        return "1.0.0"


# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize default projects on startup
def init_default_data():
    try:
        from backend.database import SessionLocal, engine, Base
        from backend.models import Project, User, CosmeticMIS, Dimension, Function
        from sqlalchemy import inspect
        
        # Drop old dimension/function tables if they do not have the new schema columns
        inspector = inspect(engine)
        if "dimension" in inspector.get_table_names():
            cols = [c["name"] for c in inspector.get_columns("dimension")]
            if "tol_plus" not in cols or "lcl" in cols:
                print("Old dimension table detected. Dropping table for recreation...")
                Dimension.__table__.drop(bind=engine, checkfirst=True)

        if "function" in inspector.get_table_names():
            cols = [c["name"] for c in inspector.get_columns("function")]
            if "target_cpk" not in cols or "function_name" in cols or "spec" in cols or "method" in cols:
                print("Old function table detected. Dropping table for recreation...")
                Function.__table__.drop(bind=engine, checkfirst=True)

        # Đảm bảo tất cả các bảng được đăng ký vào Base trước khi tạo
        Base.metadata.create_all(bind=engine)
        
        db = SessionLocal()
        # Check if Co-molded project exists
        project = db.query(Project).filter(Project.name == "Co-molded").first()
        if not project:
            project = Project(
                name="Co-molded",
                description="Dự án Co-molded - Tiêu chuẩn kiểm tra ngoại quan"
            )
            db.add(project)
            db.commit()
            db.refresh(project)
            
        import openpyxl

        def to_str(v):
            return str(v) if v is not None else None

        def calculate_bound(nom_val, tol_val):
            try:
                if nom_val is None or tol_val is None:
                    return None
                n = float(nom_val)
                t = float(tol_val)
                return round(n + t, 4)
            except (ValueError, TypeError):
                return None

        # Luôn đồng bộ dữ liệu Dimension từ file Excel nếu tồn tại
        # Kiểm tra ở thư mục gốc hoặc thư mục frontend
        excel_path = "Dimension.xlsm"
        if not os.path.exists(excel_path):
            excel_path = os.path.join("frontend", "Dimension.xlsm")

        if os.path.exists(excel_path):
            try:
                # Xóa dữ liệu cũ của dự án mặc định để cập nhật mới
                db.query(Dimension).filter(Dimension.project_id == project.id).delete()
                db.commit()

                wb = openpyxl.load_workbook(excel_path, data_only=True)
                sheet = wb.active # Giả định sheet active là OQC_Dimension

                row_idx = 5
                new_items = []
                while True:
                    # Check if FAI# (col 3) is empty
                    fai_val = sheet.cell(row=row_idx, column=3).value
                    # If both this row and next row are empty, stop
                    if fai_val is None:
                        next_fai_val = sheet.cell(row=row_idx+1, column=3).value
                        if next_fai_val is None:
                            break
                        else:
                            row_idx += 1
                            continue

                    # Read columns B to L (columns 2 to 12)
                    spc = sheet.cell(row=row_idx, column=2).value
                    fai_no = sheet.cell(row=row_idx, column=3).value
                    description = sheet.cell(row=row_idx, column=4).value
                    target_cpk = sheet.cell(row=row_idx, column=5).value
                    dimension_type = sheet.cell(row=row_idx, column=6).value
                    nominal = sheet.cell(row=row_idx, column=7).value
                    tol_plus = sheet.cell(row=row_idx, column=8).value
                    tol_minus = sheet.cell(row=row_idx, column=9).value
                    inspection_method = sheet.cell(row=row_idx, column=10).value

                    calculated_usl = calculate_bound(nominal, tol_plus)
                    calculated_lsl = calculate_bound(nominal, tol_minus)

                    item = Dimension(
                        project_id=project.id,
                        spc=to_str(spc),
                        fai_no=to_str(fai_no),
                        description=to_str(description),
                        target_cpk=to_str(target_cpk),
                        dimension_type=to_str(dimension_type),
                        nominal=to_str(nominal),
                        tol_plus=to_str(tol_plus),
                        tol_minus=to_str(tol_minus),
                        inspection_method=to_str(inspection_method),
                        usl=to_str(calculated_usl),
                        lsl=to_str(calculated_lsl),
                        note=""
                    )
                    new_items.append(item)
                    row_idx += 1

                if new_items:
                    db.add_all(new_items)
                    db.commit()
                    print(f"Da dong bo {len(new_items)} dong tu {excel_path}")
            except Exception as inner_e:
                print(f"Loi khi doc file Excel Dimension: {inner_e}")
        else:
            print(f"Khong tim thay file Dimension.xlsm, bo qua cap nhat.")

        function_excel_path = "Function.xlsm"
        if not os.path.exists(function_excel_path):
            function_excel_path = os.path.join("frontend", "Function.xlsm")

        if os.path.exists(function_excel_path):
            try:
                db.query(Function).filter(Function.project_id == project.id).delete()
                db.commit()

                wb = openpyxl.load_workbook(function_excel_path, data_only=True)
                sheet = wb.active

                row_idx = 5
                new_items = []
                while True:
                    item_no = sheet.cell(row=row_idx, column=2).value
                    description = sheet.cell(row=row_idx, column=3).value
                    next_item_no = sheet.cell(row=row_idx + 1, column=2).value
                    next_description = sheet.cell(row=row_idx + 1, column=3).value

                    if item_no is None and description is None:
                        if next_item_no is None and next_description is None:
                            break
                        row_idx += 1
                        continue

                    if description is None:
                        row_idx += 1
                        continue

                    target_cpk_cell = sheet.cell(row=row_idx, column=4)
                    nominal_cell = sheet.cell(row=row_idx, column=5)
                    tol_plus_cell = sheet.cell(row=row_idx, column=6)
                    tol_minus_cell = sheet.cell(row=row_idx, column=7)
                    inspection_method_cell = sheet.cell(row=row_idx, column=8)
                    usl_cell = sheet.cell(row=row_idx, column=9)
                    lsl_cell = sheet.cell(row=row_idx, column=10)

                    def to_excel_str(cell):
                        value = cell.value
                        if value is None:
                            return None
                        if isinstance(value, (int, float)) and "0.000" in str(cell.number_format):
                            return f"{float(value):.3f}"
                        return str(value)

                    item = Function(
                        project_id=project.id,
                        item_no=to_str(item_no),
                        description=to_str(description),
                        target_cpk=to_excel_str(target_cpk_cell),
                        nominal=to_excel_str(nominal_cell),
                        tol_plus=to_excel_str(tol_plus_cell),
                        tol_minus=to_excel_str(tol_minus_cell),
                        inspection_method=to_excel_str(inspection_method_cell),
                        usl=to_excel_str(usl_cell),
                        lsl=to_excel_str(lsl_cell),
                        note=""
                    )
                    new_items.append(item)
                    row_idx += 1

                if new_items:
                    db.add_all(new_items)
                    db.commit()
                    print(f"Da dong bo {len(new_items)} dong tu {function_excel_path}")
            except Exception as inner_e:
                print(f"Loi khi doc file Excel Function: {inner_e}")
        else:
            print(f"Khong tim thay file Function.xlsm, bo qua cap nhat.")
            
        db.close()
    except Exception as e:
        import traceback
        print(f"Note: Could not initialize default data: {e}")
        traceback.print_exc()

# Initialize on startup
init_default_data()

# Token that changes on each process start — used by frontend to auto-reload on server updates
import time
app.state.reload_token = str(time.time())

# Create static and uploads dir if they don't exist
os.makedirs("static", exist_ok=True)
os.makedirs("uploads", exist_ok=True)

# Mount static files (CSS, JS)
app.mount("/static", StaticFiles(directory="static"), name="static")
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# Configure Jinja2 templates pointing to the 'template' directory
templates = Jinja2Templates(directory="template")

# Include backend routes
app.include_router(api_router, prefix="/api")

@app.get("/", response_class=HTMLResponse)
async def read_root(request: Request):
    return templates.TemplateResponse(
        request=request,
        name="index.html",
        context={"app_version": get_app_version()}
    )

@app.get("/register", response_class=HTMLResponse)
async def read_register(request: Request):
    return templates.TemplateResponse(request=request, name="register.html")

if __name__ == "__main__":
    import uvicorn
    import webbrowser
    import threading

    def open_browser():
        webbrowser.open("http://127.0.0.1:4000")
        
    # Wait a bit for the server to start, then open the browser
    threading.Timer(1.5, open_browser).start()
    
    uvicorn.run("main:app", host="127.0.0.1", port=4000, reload=True)


@app.get('/api/reload_token')
async def get_reload_token():
    return {"token": app.state.reload_token}
  