from datetime import timedelta
from fastapi import APIRouter, Depends, HTTPException, status, File, UploadFile, Form
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
import os
import uuid
import shutil

from backend.database import get_db
from backend.models import User, CosmeticMIS, Dimension, Function, Project
from backend.schemas import (
    UserCreate, UserResponse, Token, 
    CosmeticMISResponse, DimensionCreate, DimensionResponse,
    FunctionCreate, FunctionResponse, ProjectCreate, ProjectResponse
)
import importlib.util
from backend.auth import (
    get_password_hash,
    verify_password,
    create_access_token,
    get_current_user,
    ACCESS_TOKEN_EXPIRE_MINUTES
)
from backend.menu_config import COSMETIC_MENU


router = APIRouter()

@router.post("/register", response_model=UserResponse)
def register(user: UserCreate, db: Session = Depends(get_db)):
    try:
        db_user = db.query(User).filter(User.username == user.username).first()
        if db_user:
            raise HTTPException(status_code=400, detail="Tên đăng nhập đã tồn tại. Vui lòng chọn tên đăng nhập khác.")
        
        hashed_password = get_password_hash(user.password)
        new_user = User(
            username=user.username, 
            hashed_password=hashed_password,
            role="pending",
            full_name=user.full_name,
            phone_number=user.phone_number,
            department=user.department,
            email=user.email
        )
        db.add(new_user)
        db.commit()
        db.refresh(new_user)
        return new_user
    except Exception as e:
        import traceback
        raise HTTPException(status_code=500, detail=str(traceback.format_exc()))

@router.post("/login", response_model=Token)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == form_data.username).first()
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.username}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

@router.get("/status")
async def get_status():
    return {"status": "ok", "message": "Backend API is running."}

@router.get("/me", response_model=UserResponse)
def get_current_user_info(current_user: User = Depends(get_current_user)):
    return current_user

@router.get("/data")
async def get_data(current_user: User = Depends(get_current_user)):
    if current_user.role not in ["admin", "user"]:
        raise HTTPException(status_code=403, detail="Tài khoản chưa được duyệt")
    # Placeholder for data analysis logic, now protected!
    return {"data": [10, 20, 30, 40, 50], "description": "Sample data", "user": current_user.username}

@router.post("/admin/approve_user/{username}")
def approve_user(username: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can approve users")
    
    user = db.query(User).filter(User.username == username).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    user.role = "user"
    db.commit()
    return {"message": f"User {username} approved successfully"}

@router.delete("/admin/delete_user/{username}")
def delete_user(username: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can delete users")
    
    user = db.query(User).filter(User.username == username).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    if user.username == current_user.username:
        raise HTTPException(status_code=400, detail="Không thể xóa tài khoản của chính mình")
        
    db.delete(user)
    db.commit()
    return {"message": f"User {username} deleted successfully"}

@router.get("/admin/users", response_model=list[UserResponse])
def get_all_users(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can view users")
    users = db.query(User).all()
    return users

@router.get("/menu")
def get_menu(current_user: User = Depends(get_current_user)):
    # Load consolidated menu from backend/menu_config.py
    menu = [
        {
            "group": "Cosmetic",
            "id": "group-cosmetic",
            "icon": "fa-solid fa-wand-magic-sparkles",
            "items": COSMETIC_MENU
        },
        {
            "is_single": True,
            "title": "Dimension",
            "id": "dimension",
            "icon": "fa-solid fa-ruler-combined"
        },
        {
            "is_single": True,
            "title": "Function",
            "id": "function",
            "icon": "fa-solid fa-gears"
        }
    ]
    if current_user.role == "admin":
        menu.append({
            "group": "Settings",
            "id": "group-settings",
            "icon": "fa-solid fa-sliders",
            "items": [
                {
                    "id": "settings-project",
                    "title": "Cài đặt dự án",
                    "icon": "fa-solid fa-diagram-project"
                },
                {
                    "id": "settings-user",
                    "title": "Quản lý người dùng",
                    "icon": "fa-solid fa-users"
                }
            ]
        })
    return menu

# --- Cosmetic MIS Endpoints ---

@router.get("/data/cosmetic/mis", response_model=list[CosmeticMISResponse])
def get_cosmetic_mis(project_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role not in ["admin", "user"]:
        raise HTTPException(status_code=403, detail="Tài khoản chưa được duyệt")
    return db.query(CosmeticMIS).filter(CosmeticMIS.project_id == project_id).order_by(CosmeticMIS.id).all()

@router.post("/admin/cosmetic/mis", response_model=CosmeticMISResponse)
def create_cosmetic_mis(
    item_no: str = Form(None),
    defect_mode: str = Form(...),
    ers_spec: str = Form(None),
    avi_spec: str = Form(None),
    method: str = Form(None),
    lighting_intensity: str = Form(None),
    image_ok: UploadFile = File(None),
    image_ng: UploadFile = File(None),
    note: str = Form(None),
    annotations_ok: str = Form(None),
    annotations_ng: str = Form(None),
    project_id: int = Form(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can modify data")

    image_ok_path = None
    image_ng_path = None
    upload_dir = "uploads"
    
    if image_ok:
        ext = image_ok.filename.split('.')[-1]
        filename = f"{uuid.uuid4().hex}.{ext}"
        filepath = os.path.join(upload_dir, filename)
        with open(filepath, "wb") as buffer:
            shutil.copyfileobj(image_ok.file, buffer)
        image_ok_path = f"/uploads/{filename}"

    if image_ng:
        ext = image_ng.filename.split('.')[-1]
        filename = f"{uuid.uuid4().hex}.{ext}"
        filepath = os.path.join(upload_dir, filename)
        with open(filepath, "wb") as buffer:
            shutil.copyfileobj(image_ng.file, buffer)
        image_ng_path = f"/uploads/{filename}"

    new_item = CosmeticMIS(
        item_no=item_no,
        defect_mode=defect_mode,
        ers_spec=ers_spec,
        avi_spec=avi_spec,
        method=method,
        lighting_intensity=lighting_intensity,
        image_ok_path=image_ok_path,
        image_ng_path=image_ng_path,
        note=note,
        annotations_ok=annotations_ok,
        annotations_ng=annotations_ng,
        project_id=project_id
    )
    db.add(new_item)
    db.commit()
    db.refresh(new_item)
    return new_item

@router.put("/admin/cosmetic/mis/{item_id}", response_model=CosmeticMISResponse)
def update_cosmetic_mis(
    item_id: int,
    item_no: str = Form(None),
    defect_mode: str = Form(...),
    ers_spec: str = Form(None),
    avi_spec: str = Form(None),
    method: str = Form(None),
    lighting_intensity: str = Form(None),
    image_ok: UploadFile = File(None),
    image_ng: UploadFile = File(None),
    note: str = Form(None),
    annotations_ok: str = Form(None),
    annotations_ng: str = Form(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can modify data")

    item = db.query(CosmeticMIS).filter(CosmeticMIS.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    upload_dir = "uploads"

    # Delete old file and save new file if image_ok is uploaded
    if image_ok and image_ok.filename:
        if item.image_ok_path:
            old_filepath = os.path.join(os.getcwd(), item.image_ok_path.lstrip("/"))
            if os.path.exists(old_filepath):
                os.remove(old_filepath)
        
        ext = image_ok.filename.split('.')[-1]
        filename = f"{uuid.uuid4().hex}.{ext}"
        filepath = os.path.join(upload_dir, filename)
        with open(filepath, "wb") as buffer:
            shutil.copyfileobj(image_ok.file, buffer)
        item.image_ok_path = f"/uploads/{filename}"

    # Delete old file and save new file if image_ng is uploaded
    if image_ng and image_ng.filename:
        if item.image_ng_path:
            old_filepath = os.path.join(os.getcwd(), item.image_ng_path.lstrip("/"))
            if os.path.exists(old_filepath):
                os.remove(old_filepath)
        
        ext = image_ng.filename.split('.')[-1]
        filename = f"{uuid.uuid4().hex}.{ext}"
        filepath = os.path.join(upload_dir, filename)
        with open(filepath, "wb") as buffer:
            shutil.copyfileobj(image_ng.file, buffer)
        item.image_ng_path = f"/uploads/{filename}"

    item.item_no = item_no
    item.defect_mode = defect_mode
    item.ers_spec = ers_spec
    item.avi_spec = avi_spec
    item.method = method
    item.lighting_intensity = lighting_intensity
    item.note = note
    item.annotations_ok = annotations_ok
    item.annotations_ng = annotations_ng
    
    db.commit()
    db.refresh(item)
    return item

@router.delete("/admin/cosmetic/mis/{item_id}")
def delete_cosmetic_mis(item_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can delete data")
    
    item = db.query(CosmeticMIS).filter(CosmeticMIS.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
        
    if item.image_ok_path:
        filepath = os.path.join(os.getcwd(), item.image_ok_path.lstrip("/"))
        if os.path.exists(filepath):
            os.remove(filepath)
            
    if item.image_ng_path:
        filepath = os.path.join(os.getcwd(), item.image_ng_path.lstrip("/"))
        if os.path.exists(filepath):
            os.remove(filepath)
            
    db.delete(item)
    db.commit()
    return {"message": "Deleted successfully"}

@router.put("/admin/cosmetic/mis/{item_id}/annotations")
def update_annotations(
    item_id: int,
    annotations_ok: str = Form(None),
    annotations_ng: str = Form(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can modify data")

    item = db.query(CosmeticMIS).filter(CosmeticMIS.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    if annotations_ok is not None:
        item.annotations_ok = annotations_ok
    if annotations_ng is not None:
        item.annotations_ng = annotations_ng

    db.commit()
    db.refresh(item)
    return {"message": "Annotations saved", "id": item.id}

# --- Dimension Endpoints ---

@router.get("/data/dimension", response_model=list[DimensionResponse])
def get_dimension(project_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role not in ["admin", "user"]:
        raise HTTPException(status_code=403, detail="Tài khoản chưa được duyệt")
    return db.query(Dimension).filter(Dimension.project_id == project_id).order_by(Dimension.id).all()

@router.post("/admin/dimension", response_model=DimensionResponse)
def create_dimension(item: DimensionCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can modify data")
    
    new_item = Dimension(
        spc=item.spc,
        fai_no=item.fai_no,
        description=item.description,
        target_cpk=item.target_cpk,
        dimension_type=item.dimension_type,
        nominal=item.nominal,
        tol_plus=item.tol_plus,
        tol_minus=item.tol_minus,
        inspection_method=item.inspection_method,
        usl=item.usl,
        lsl=item.lsl,
        note=item.note,
        project_id=item.project_id
    )
    db.add(new_item)
    db.commit()
    db.refresh(new_item)
    return new_item

@router.put("/admin/dimension/{item_id}", response_model=DimensionResponse)
def update_dimension(
    item_id: int,
    item_data: DimensionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can modify data")
    
    item = db.query(Dimension).filter(Dimension.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    item.spc = item_data.spc
    item.fai_no = item_data.fai_no
    item.description = item_data.description
    item.target_cpk = item_data.target_cpk
    item.dimension_type = item_data.dimension_type
    item.nominal = item_data.nominal
    item.tol_plus = item_data.tol_plus
    item.tol_minus = item_data.tol_minus
    item.inspection_method = item_data.inspection_method
    item.usl = item_data.usl
    item.lsl = item_data.lsl
    item.note = item_data.note

    db.commit()
    db.refresh(item)
    return item

@router.delete("/admin/dimension/{item_id}")
def delete_dimension(item_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can delete data")
        
    item = db.query(Dimension).filter(Dimension.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
        
    db.delete(item)
    db.commit()
    return {"message": "Deleted successfully"}

# --- Function Endpoints ---

@router.get("/data/function", response_model=list[FunctionResponse])
def get_function(project_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role not in ["admin", "user"]:
        raise HTTPException(status_code=403, detail="Tài khoản chưa được duyệt")
    return db.query(Function).filter(Function.project_id == project_id).order_by(Function.id).all()

@router.post("/admin/function", response_model=FunctionResponse)
def create_function(item: FunctionCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can modify data")

    new_item = Function(
        item_no=item.item_no,
        description=item.description,
        target_cpk=item.target_cpk,
        nominal=item.nominal,
        tol_plus=item.tol_plus,
        tol_minus=item.tol_minus,
        inspection_method=item.inspection_method,
        usl=item.usl,
        lsl=item.lsl,
        note=item.note,
        project_id=item.project_id
    )
    db.add(new_item)
    db.commit()
    db.refresh(new_item)
    return new_item

@router.put("/admin/function/{item_id}", response_model=FunctionResponse)
def update_function(
    item_id: int,
    item_data: FunctionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can modify data")

    item = db.query(Function).filter(Function.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    item.item_no = item_data.item_no
    item.description = item_data.description
    item.target_cpk = item_data.target_cpk
    item.nominal = item_data.nominal
    item.tol_plus = item_data.tol_plus
    item.tol_minus = item_data.tol_minus
    item.inspection_method = item_data.inspection_method
    item.usl = item_data.usl
    item.lsl = item_data.lsl
    item.note = item_data.note

    db.commit()
    db.refresh(item)
    return item

@router.delete("/admin/function/{item_id}")
def delete_function(item_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can delete data")
        
    item = db.query(Function).filter(Function.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
        
    db.delete(item)
    db.commit()
    return {"message": "Deleted successfully"}

# --- Project Endpoints ---

@router.get("/projects", response_model=list[ProjectResponse])
def get_projects(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role not in ["admin", "user"]:
        raise HTTPException(status_code=403, detail="Tài khoản chưa được duyệt")
    return db.query(Project).order_by(Project.id).all()

@router.post("/admin/projects", response_model=ProjectResponse)
def create_project(project: ProjectCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can modify projects")
    
    existing = db.query(Project).filter(Project.name == project.name).first()
    if existing:
        raise HTTPException(status_code=400, detail="Tên dự án đã tồn tại. Vui lòng chọn tên khác.")
        
    new_project = Project(
        name=project.name,
        description=project.description
    )
    db.add(new_project)
    db.commit()
    db.refresh(new_project)
    return new_project

@router.put("/admin/projects/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: int,
    project_data: ProjectCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can modify projects")
        
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    if project_data.name != project.name:
        existing = db.query(Project).filter(Project.name == project_data.name).first()
        if existing:
            raise HTTPException(status_code=400, detail="Tên dự án đã tồn tại. Vui lòng chọn tên khác.")
            
    project.name = project_data.name
    project.description = project_data.description
    
    db.commit()
    db.refresh(project)
    return project

@router.delete("/admin/projects/{project_id}")
def delete_project(project_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can delete projects")
        
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    db.delete(project)
    db.commit()
    return {"message": "Deleted successfully"}


