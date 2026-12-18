from sqlalchemy import Column, Integer, String, DateTime
from sqlalchemy.sql import func
from database import Base


class Diploma(Base):
    __tablename__ = "diplomas"

    id = Column(Integer, primary_key=True, index=True)
    blockchain_id = Column(Integer, unique=True, nullable=True)
    student_address = Column(String, nullable=False)
    student_name = Column(String, nullable=False)
    university = Column(String, nullable=False)
    degree = Column(String, nullable=False)
    graduation_year = Column(Integer, nullable=False)
    diploma_hash = Column(String, nullable=False)
    file_path = Column(String, nullable=False)
    created_at = Column(DateTime, server_default=func.now())