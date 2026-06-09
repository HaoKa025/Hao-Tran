"""
Script reset password cho user haoka
"""
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from dotenv import load_dotenv

load_dotenv()

def reset_password():
    """Reset password cho user haoka"""
    
    print("=" * 60)
    print("RESET PASSWORD CHO USER 'haoka'")
    print("=" * 60)
    
    try:
        from backend.database import SessionLocal
        from backend.models import User
        from backend.auth import get_password_hash
        
        db = SessionLocal()
        
        # Tìm user haoka
        user = db.query(User).filter(User.username == "haoka").first()
        
        if user:
            # Reset password
            new_password = "duyhao123"
            hashed_pw = get_password_hash(new_password)
            
            # Kiểm tra độ dài
            print(f"\n1. Thông tin password:")
            print(f"   - Mật khẩu: {new_password}")
            print(f"   - Độ dài: {len(new_password)} ký tự")
            print(f"   - Hash bcrypt (trước): {hashed_pw[:20]}...")
            print(f"   - Độ dài hash: {len(hashed_pw)} ký tự")
            
            user.hashed_password = hashed_pw
            db.commit()
            print(f"\n2. Password đã được reset:")
            print(f"   - User: haoka")
            print(f"   - Password: {new_password}")
            print(f"   ✓ Thay đổi đã lưu")
        else:
            print("\n✗ Không tìm thấy user 'haoka'")
            
            # Tạo user mới
            print("\n→ Tạo user 'haoka' mới...")
            hashed_pw = get_password_hash("duyhao123")
            new_user = User(
                username="haoka",
                hashed_password=hashed_pw,
                role="admin",
                full_name="Admin Hao",
                department="Admin",
                email="admin@ers.local"
            )
            db.add(new_user)
            db.commit()
            print("   ✓ User 'haoka' đã được tạo")
        
        db.close()
        
        print("\n" + "=" * 60)
        print("✓ RESET PASSWORD HOÀN TẤT!")
        print("=" * 60)
        print(f"\nBạn có thể đăng nhập bằng:")
        print(f"  Username: haoka")
        print(f"  Password: duyhao123")
        return True
        
    except Exception as e:
        print(f"\n✗ Lỗi: {e}")
        import traceback
        traceback.print_exc()
        return False

if __name__ == "__main__":
    success = reset_password()
    sys.exit(0 if success else 1)
