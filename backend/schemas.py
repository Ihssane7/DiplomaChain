from pydantic import BaseModel, Field


class DiplomaCreate(BaseModel):
    student_address: str = Field(
        pattern=r"^0x[a-fA-F0-9]{40}$"
    )
    student_name: str = Field(min_length=1)
    university: str = Field(min_length=1)
    degree: str = Field(min_length=1)
    graduation_year: int = Field(ge=1900, le=2100)