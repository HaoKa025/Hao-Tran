from sqlalchemy import Column, Integer, String, ForeignKey

from backend.database import Base


class Dimension(Base):
    __tablename__ = "dimension"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False, default=1)
    spc = Column(String, nullable=True)
    fai_no = Column(String, nullable=True)
    description = Column(String, nullable=True)
    target_cpk = Column(String, nullable=True)
    dimension_type = Column(String, nullable=True)
    nominal = Column(String, nullable=True)
    tol_plus = Column(String, nullable=True)
    tol_minus = Column(String, nullable=True)
    inspection_method = Column(String, nullable=True)
    usl = Column(String, nullable=True)
    lsl = Column(String, nullable=True)
    note = Column(String, nullable=True)
