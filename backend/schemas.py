from pydantic import BaseModel

class UserCreate(BaseModel):
    username: str
    password: str
    full_name: str | None = None
    phone_number: str | None = None
    department: str | None = None
    email: str | None = None

class UserResponse(BaseModel):
    id: int
    username: str
    role: str
    full_name: str | None = None
    phone_number: str | None = None
    department: str | None = None
    email: str | None = None

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    username: str | None = None

class CosmeticMISBase(BaseModel):
    project_id: int
    item_no: str | None = None
    defect_mode: str
    ers_spec: str | None = None
    avi_spec: str | None = None
    method: str | None = None
    lighting_intensity: str | None = None
    note: str | None = None

class CosmeticMISResponse(CosmeticMISBase):
    id: int
    image_ok_path: str | None = None
    image_ng_path: str | None = None
    annotations_ok: str | None = None
    annotations_ng: str | None = None

    class Config:
        from_attributes = True

class DimensionBase(BaseModel):
    project_id: int
    spc: str | None = None
    fai_no: str | None = None
    description: str | None = None
    target_cpk: str | None = None
    dimension_type: str | None = None
    nominal: str | None = None
    tol_plus: str | None = None
    tol_minus: str | None = None
    inspection_method: str | None = None
    usl: str | None = None
    lsl: str | None = None
    note: str | None = None

class DimensionCreate(DimensionBase):
    pass

class DimensionResponse(DimensionBase):
    id: int

    class Config:
        from_attributes = True

class FunctionBase(BaseModel):
    project_id: int
    item_no: str | None = None
    description: str
    target_cpk: str | None = None
    nominal: str | None = None
    tol_plus: str | None = None
    tol_minus: str | None = None
    inspection_method: str | None = None
    usl: str | None = None
    lsl: str | None = None
    note: str | None = None

class FunctionCreate(FunctionBase):
    pass

class FunctionResponse(FunctionBase):
    id: int

    class Config:
        from_attributes = True

class ProjectBase(BaseModel):
    name: str
    description: str | None = None

class ProjectCreate(ProjectBase):
    pass

class ProjectResponse(ProjectBase):
    id: int

    class Config:
        from_attributes = True
