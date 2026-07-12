import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

import shutil
import datetime
from typing import List, Optional
from fastapi import FastAPI, Depends, HTTPException, UploadFile, File, status, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

import models, schemas, auth, nlp_engine, job_service
from database import get_db, engine

# Ensure directories exist
os.makedirs("uploads", exist_ok=True)

# Create tables on startup
models.Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="CareerPilot AI API",
    description="Intelligent Job Market Analysis Platform APIs",
    version="1.0.0"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Allow all origins for dev
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Authentication APIs ---

@app.post("/api/v1/auth/register", status_code=status.HTTP_201_CREATED)
def register_user(user_data: schemas.UserCreate, db: Session = Depends(get_db)):
    # Check if user already exists
    existing = db.query(models.User).filter(models.User.email == user_data.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
        
    hashed_pwd = auth.get_password_hash(user_data.password)
    user = models.User(
        email=user_data.email,
        full_name=user_data.full_name,
        password_hash=hashed_pwd
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return {"message": "User registered successfully", "user_id": user.id}

@app.post("/api/v1/auth/login", response_model=schemas.Token)
def login_user(user_credentials: schemas.UserLogin, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == user_credentials.email).first()
    if not user or not auth.verify_password(user_credentials.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials"
        )
        
    access_token = auth.create_access_token(data={"sub": user.email})
    return {
        "access_token": access_token,
        "token_type": "Bearer",
        "expires_in": auth.ACCESS_TOKEN_EXPIRE_MINUTES * 60
    }

@app.get("/api/v1/auth/verify")
def verify_token(current_user: models.User = Depends(auth.get_current_user)):
    return {"valid": True, "email": current_user.email}

# --- User & Profile APIs ---

@app.get("/api/v1/users/me")
def get_current_user_profile(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    profile = db.query(models.UserProfile).filter(models.UserProfile.user_id == current_user.id).first()
    
    # Retrieve user skills
    skills_query = db.query(models.UserSkill).filter(models.UserSkill.user_id == current_user.id).all()
    skills_list = [s.skill.skill_name for s in skills_query if s.skill]
    
    # Retrieve resume
    resume = db.query(models.Resume).filter(models.Resume.user_id == current_user.id).order_by(models.Resume.uploaded_at.desc()).first()
    
    return {
        "id": current_user.id,
        "full_name": current_user.full_name,
        "email": current_user.email,
        "role": current_user.role,
        "profile": {
            "experience": profile.experience if profile else "Not Set",
            "target_role": profile.target_role if profile else "Not Set",
            "preferred_location": profile.preferred_location if profile else "",
            "job_type": profile.job_type if profile else "",
            "expected_salary": profile.expected_salary if profile else 0,
        } if profile else None,
        "skills": skills_list,
        "resume": {
            "id": resume.id,
            "resume_score": resume.resume_score,
            "uploaded_at": resume.uploaded_at
        } if resume else None
    }

@app.put("/api/v1/users/me")
def update_profile(
    profile_data: schemas.ProfileCreate,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    profile = db.query(models.UserProfile).filter(models.UserProfile.user_id == current_user.id).first()
    if profile:
        profile.experience = profile_data.experience
        profile.target_role = profile_data.target_role
        profile.preferred_location = profile_data.preferred_location
        profile.job_type = profile_data.job_type
        profile.expected_salary = profile_data.expected_salary
    else:
        profile = models.UserProfile(
            user_id=current_user.id,
            experience=profile_data.experience,
            target_role=profile_data.target_role,
            preferred_location=profile_data.preferred_location,
            job_type=profile_data.job_type,
            expected_salary=profile_data.expected_salary
        )
        db.add(profile)
        
    db.commit()
    return {"message": "Profile updated successfully"}

# --- Resume Management APIs ---

@app.post("/api/v1/resume/upload", response_model=schemas.ResumeUploadResponse)
async def upload_resume(
    file: UploadFile = File(...),
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    if not file.filename.endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")
        
    # Save PDF locally
    file_path = f"uploads/{current_user.id}_{int(datetime.datetime.utcnow().timestamp())}.pdf"
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    # Parse Resume
    extracted_text = nlp_engine.extract_text_from_pdf(file_path)
    skills, experience_years, score = nlp_engine.parse_resume_details(extracted_text)
    
    # Save Resume object in DB
    resume = models.Resume(
        user_id=current_user.id,
        file_path=file_path,
        extracted_text=extracted_text,
        resume_score=score
    )
    db.add(resume)
    
    # Update user profile dynamically if not present
    profile = db.query(models.UserProfile).filter(models.UserProfile.user_id == current_user.id).first()
    
    # Guess target role based on best match from extracted skills
    best_role = "Backend Developer"
    if skills:
        matches = nlp_engine.calculate_role_matches(skills)
        if matches:
            best_role = matches[0]["role"]
            
    if not profile:
        profile = models.UserProfile(
            user_id=current_user.id,
            experience=experience_years,
            target_role=best_role
        )
        db.add(profile)
    else:
        # Just update experience if it was default
        if profile.experience in ["Not Set", "Entry Level (< 1 year)"]:
            profile.experience = experience_years
            
    # Refresh UserSkills (Clear old and add new)
    db.query(models.UserSkill).filter(models.UserSkill.user_id == current_user.id).delete()
    
    for skill_name in skills:
        # Find or create skill in DB
        db_skill = db.query(models.Skill).filter(models.Skill.skill_name.ilike(skill_name)).first()
        if not db_skill:
            db_skill = models.Skill(skill_name=skill_name, category="extracted")
            db.add(db_skill)
            db.commit()
            db.refresh(db_skill)
            
        user_skill = models.UserSkill(
            user_id=current_user.id,
            skill_id=db_skill.id,
            proficiency_level="Intermediate"
        )
        db.add(user_skill)
        
    # Auto-generate a fresh roadmap for the user based on the target role
    target_role = profile.target_role
    missing_skills = nlp_engine.perform_skill_gap_analysis(skills, target_role)
    roadmap_steps = nlp_engine.generate_roadmap_steps(missing_skills)
    
    # Clear old roadmap
    db.query(models.RoadmapStep).filter(models.RoadmapStep.user_id == current_user.id).delete()
    # Add new steps
    for step in roadmap_steps:
        db_step = models.RoadmapStep(
            user_id=current_user.id,
            step_title=step["step_title"],
            skill_name=step["skill_name"],
            status="Pending",
            estimated_time=step["estimated_time"]
        )
        db.add(db_step)
        
    db.commit()
    
    return {
        "resume_id": resume.id,
        "status": "Uploaded and parsed successfully",
        "resume_score": score,
        "extracted_skills": skills,
        "experience_years": experience_years
    }

# --- AI Analytics & Insights APIs ---

@app.get("/api/v1/ai/predict-role")
def get_career_recommendations(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    skills_query = db.query(models.UserSkill).filter(models.UserSkill.user_id == current_user.id).all()
    skills_list = [s.skill.skill_name for s in skills_query if s.skill]
    
    if not skills_list:
        return {"recommended_roles": []}
        
    recommendations = nlp_engine.calculate_role_matches(skills_list)
    return {"recommended_roles": recommendations}

@app.get("/api/v1/ai/skill-gap", response_model=schemas.SkillGapResponse)
def get_skill_gap_analysis(
    role: Optional[str] = None,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    profile = db.query(models.UserProfile).filter(models.UserProfile.user_id == current_user.id).first()
    
    target_role = role or (profile.target_role if profile else "Backend Developer")
    
    skills_query = db.query(models.UserSkill).filter(models.UserSkill.user_id == current_user.id).all()
    skills_list = [s.skill.skill_name for s in skills_query if s.skill]
    
    missing_skills = nlp_engine.perform_skill_gap_analysis(skills_list, target_role)
    
    return {
        "missing_skills": missing_skills,
        "target_role": target_role
    }

# --- Learning Roadmap APIs ---

@app.get("/api/v1/roadmap", response_model=List[schemas.RoadmapStepOut])
def get_roadmap(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    steps = db.query(models.RoadmapStep).filter(models.RoadmapStep.user_id == current_user.id).all()
    return steps

@app.post("/api/v1/roadmap/generate", response_model=List[schemas.RoadmapStepOut])
def generate_roadmap(
    role: Optional[str] = None,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    profile = db.query(models.UserProfile).filter(models.UserProfile.user_id == current_user.id).first()
    target_role = role or (profile.target_role if profile else "Backend Developer")
    
    skills_query = db.query(models.UserSkill).filter(models.UserSkill.user_id == current_user.id).all()
    skills_list = [s.skill.skill_name for s in skills_query if s.skill]
    
    missing_skills = nlp_engine.perform_skill_gap_analysis(skills_list, target_role)
    roadmap_steps = nlp_engine.generate_roadmap_steps(missing_skills)
    
    # Delete old steps
    db.query(models.RoadmapStep).filter(models.RoadmapStep.user_id == current_user.id).delete()
    
    # Save new steps
    db_steps = []
    for step in roadmap_steps:
        db_step = models.RoadmapStep(
            user_id=current_user.id,
            step_title=step["step_title"],
            skill_name=step["skill_name"],
            status="Pending",
            estimated_time=step["estimated_time"]
        )
        db.add(db_step)
        db_steps.append(db_step)
        
    db.commit()
    return db_steps

@app.patch("/api/v1/roadmap/progress/{step_id}", response_model=schemas.RoadmapStepOut)
def update_roadmap_step(
    step_id: str,
    progress_data: schemas.RoadmapProgressUpdate,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    step = db.query(models.RoadmapStep).filter(
        models.RoadmapStep.id == step_id,
        models.RoadmapStep.user_id == current_user.id
    ).first()
    
    if not step:
        raise HTTPException(status_code=404, detail="Roadmap step not found")
        
    step.status = progress_data.status
    db.commit()
    db.refresh(step)
    return step

# --- Live Jobs & Saved Jobs APIs ---

@app.get("/api/v1/jobs/live")
def get_jobs(
    role: Optional[str] = None,
    location: Optional[str] = None,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    profile = db.query(models.UserProfile).filter(models.UserProfile.user_id == current_user.id).first()
    search_role = role or (profile.target_role if profile else "")
    search_loc = location or (profile.preferred_location if profile else "")
    
    # Fetch jobs (Adzuna or mock local db)
    jobs = job_service.get_or_fetch_jobs(db, query=search_role, location=search_loc)
    
    # Get user skills for calculating matches
    skills_query = db.query(models.UserSkill).filter(models.UserSkill.user_id == current_user.id).all()
    skills_list = [s.skill.skill_name for s in skills_query if s.skill]
    
    # Calculate match details for each job
    job_matches = []
    for job in jobs:
        score, matched, missing = job_service.match_job_with_user_skills(skills_list, job)
        job_matches.append({
            "id": job.id,
            "title": job.title,
            "company_name": job.company_name,
            "location": job.location,
            "salary_min": job.salary_min,
            "salary_max": job.salary_max,
            "description": job.description,
            "job_url": job.job_url,
            "posted_date": job.posted_date,
            "match_score": score,
            "matched_skills": matched,
            "missing_skills": missing
        })
        
    # Sort matches by score descending
    job_matches = sorted(job_matches, key=lambda x: x["match_score"], reverse=True)
    return job_matches

@app.get("/api/v1/saved-jobs", response_model=List[schemas.SavedJobOut])
def get_saved_jobs(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    saved = db.query(models.SavedJob).filter(models.SavedJob.user_id == current_user.id).all()
    return saved

@app.post("/api/v1/saved-jobs")
def save_job(
    payload: dict,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    job_id = payload.get("job_id")
    if not job_id:
        raise HTTPException(status_code=400, detail="job_id is required")
        
    # Check if job exists
    job = db.query(models.Job).filter(models.Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
        
    # Check if already saved
    existing = db.query(models.SavedJob).filter(
        models.SavedJob.user_id == current_user.id,
        models.SavedJob.job_id == job_id
    ).first()
    if existing:
        return {"message": "Job already saved"}
        
    saved = models.SavedJob(user_id=current_user.id, job_id=job_id)
    db.add(saved)
    db.commit()
    return {"message": "Job saved successfully"}

@app.delete("/api/v1/saved-jobs/{job_id}")
def remove_saved_job(
    job_id: str,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    saved = db.query(models.SavedJob).filter(
        models.SavedJob.user_id == current_user.id,
        models.SavedJob.job_id == job_id
    ).first()
    
    if not saved:
        raise HTTPException(status_code=404, detail="Saved job not found")
        
    db.delete(saved)
    db.commit()
    return {"message": "Job removed from saved list"}

# --- Market Trends Analytics APIs ---

@app.get("/api/v1/analytics/trends")
def get_market_trends(
    role: Optional[str] = None,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    """
    Returns REAL market trend data computed from live job listings.
    Skill demand % = how often each skill appears in actual job descriptions.
    Salary growth = derived from real salary data in job postings.
    City distribution = computed from actual job location fields.
    """
    # Fetch real jobs (from RemoteOK / Remotive APIs)
    query = role or ""
    jobs_raw = job_service.get_or_fetch_jobs(db, query=query, location="")
    
    # Convert ORM objects to dicts for trend computation
    jobs_as_dicts = [
        {
            "title": j.title,
            "description": j.description or "",
            "location": j.location or "",
            "salary_min": j.salary_min,
            "salary_max": j.salary_max,
        }
        for j in jobs_raw
    ]
    
    # Compute real trends from the live job data
    trends = job_service.compute_real_market_trends(jobs_as_dicts)

    return trends
