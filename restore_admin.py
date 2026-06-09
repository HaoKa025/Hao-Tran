"""
Restore or create an admin user in the current database.
Default username: haoka
Default temporary password: Admin@12345
Run: python restore_admin.py [username] [password]
"""
import sys
import os

# Ensure venv path if needed
sys.path.append(os.path.join(os.getcwd(), 'venv'))

from backend.database import SessionLocal
from backend.models import User
from backend.auth import get_password_hash

def restore_admin(username='haoka', password='Admin@12345'):
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.username == username).first()
        hashed = get_password_hash(password)
        if user:
            user.hashed_password = hashed
            user.role = 'admin'
            db.commit()
            print(f"UPDATED {username} -> role=admin")
        else:
            new_user = User(
                username=username,
                hashed_password=hashed,
                role='admin',
                full_name=username
            )
            db.add(new_user)
            db.commit()
            print(f"CREATED admin user: {username}")
    except Exception as e:
        print('ERROR', e)
    finally:
        db.close()

if __name__ == '__main__':
    args = sys.argv[1:]
    if len(args) >= 1:
        uname = args[0]
    else:
        uname = 'haoka'
    if len(args) >= 2:
        pwd = args[1]
    else:
        pwd = 'Admin@12345'
    restore_admin(uname, pwd)
