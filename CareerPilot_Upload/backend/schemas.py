from pydantic import BaseModel, EmailStr
from typing import List, Optional
from datetime import datetime

# Token Schemas
class Token(BaseModel):
    access_token: str
    token_type: str
    expires_in: int

class TokenData(BaseModel):
    email: Optional[str] = None

# User Schemas
class UserBase(BaseModel):
    email: EmailStr
    full_name: str

class UserCreate(UserBase):
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserOut(UserBase):
    id: str
    role: str
    created_at: datetime
    
    class Config:
        from_attributes = True

# Profile Schemas
class ProfileBase(BaseModel):
    experience: str
    target_role: str
    preferred_location: Optional[str] = None
    job_type: Optional[str] = None
    expected_salary: Optional[int] = None

class ProfileCreate(ProfileBase):
    pass

class ProfileOut(ProfileBase):
    id: str
    user_id: str
    updated_at: datetime
    
    class Config:
        from_attributes = True

# Resume Schemas
class ResumeOut(BaseModel):
    id: str
    file_path: str
    resume_score: int
    uploaded_at: datetime
    
    class Config:
        from_attributes = True

class ResumeUploadResponse(BaseModel):
    resume_id: str
    status: str
    resume_score: int
    extracted_skills: List[str]
    experience_years: str

# Skill Schemas
class SkillBase(BaseModel):
    skill_name: str
    category: Optional[str] = None

class SkillOut(SkillBase):
    id: str
    
    class Config:
        from_attributes = True

class UserSkillOut(BaseModel):
    skill: SkillOut
    proficiency_level: str
    
    class Config:
        from_attributes = True

class SkillGapResponse(BaseModel):
    missing_skills: List[str]
    target_role: str

# Job Schemas
class JobOut(BaseModel):
    id: str
    title: str
    company_name: str
    location: Optional[str] = None
    salary_min: Optional[int] = None
    salary_max: Optional[int] = None
    description: Optional[str] = None
    job_url: Optional[str] = None
    posted_date: datetime
    
    class Config:
        from_attributes = True

class JobMatchOut(BaseModel):
    id: str
    job: JobOut
    match_score: float
    matched_skills: List[str]
    missing_skills: List[str]
    
    class Config:
        from_attributes = True

class SavedJobOut(BaseModel):
    id: str
    job: JobOut
    saved_at: datetime
    
    class Config:
        from_attributes = True

class RoadmapStepOut(BaseModel):
    id: str
    step_title: str
    skill_name: str
    status: str
    estimated_time: Optional[str] = None
    
    class Config:
        from_attributes = True

class RoadmapProgressUpdate(BaseModel):
    status: str # Completed / Pending
