from sqlalchemy import Column, Integer, String, ForeignKey

from backend.database import Base


class CosmeticMIS(Base):
    __tablename__ = "cosmetic_mis"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False, default=1)
    item_no = Column(String, nullable=True)
    defect_mode = Column(String, nullable=False)
    image_ok_path = Column(String, nullable=True)
    image_ng_path = Column(String, nullable=True)
    ers_spec = Column(String, nullable=True)
    avi_spec = Column(String, nullable=True)
    method = Column(String, nullable=True)
    lighting_intensity = Column(String, nullable=True)
    note = Column(String, nullable=True)
    annotations_ok = Column(String, nullable=True)  # JSON: list of {x, y, w, h} rectangles
    annotations_ng = Column(String, nullable=True)  # JSON: list of {x, y, w, h} rectangles
