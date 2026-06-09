from sqlalchemy import Column, Integer, String, ForeignKey

from backend.database import Base


class Function(Base):
    __tablename__ = "function"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False, default=1)
    item_no = Column(String, nullable=True)
    description = Column(String, nullable=False)
    target_cpk = Column(String, nullable=True)
    nominal = Column(String, nullable=True)
    tol_plus = Column(String, nullable=True)
    tol_minus = Column(String, nullable=True)
    inspection_method = Column(String, nullable=True)
    usl = Column(String, nullable=True)
    lsl = Column(String, nullable=True)
    note = Column(String, nullable=True)
