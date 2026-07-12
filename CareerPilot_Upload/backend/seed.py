import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from database import engine, SessionLocal
import models
from nlp_engine import SKILL_DICTIONARY
from job_service import MOCK_JOBS

def seed_database():
    # 1. Create all tables
    print("Creating database tables...")
    models.Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    try:
        # 2. Seed Skills
        print("Seeding skills database...")
        existing_skills_count = db.query(models.Skill).count()
        if existing_skills_count == 0:
            skills_to_add = []
            added_skill_names = set()
            for category, skills in SKILL_DICTIONARY.items():
                for skill_name in skills:
                    # Capitalize for display
                    display_name = skill_name.upper() if len(skill_name) <= 3 else skill_name.title()
                    # Custom capitalization exceptions
                    if skill_name == "nodejs":
                        display_name = "Node.js"
                    elif skill_name == "nestjs":
                        display_name = "NestJS"
                    elif skill_name == "reactjs":
                        display_name = "React"
                    elif skill_name == "nextjs":
                        display_name = "Next.js"
                    elif skill_name == "aws":
                        display_name = "AWS"
                    elif skill_name == "gcp":
                        display_name = "GCP"
                    elif skill_name == "sql":
                        display_name = "SQL"
                    elif skill_name == "html":
                        display_name = "HTML"
                    elif skill_name == "css":
                        display_name = "CSS"
                    elif skill_name == "ci/cd":
                        display_name = "CI/CD"
                    elif skill_name == "ui/ux":
                        display_name = "UI/UX"
                    elif skill_name == "api":
                        display_name = "API"
                    elif skill_name == "apis":
                        display_name = "APIs"
                    elif skill_name == "rest api":
                        display_name = "REST API"
                    elif skill_name == "restful api":
                        display_name = "RESTful API"
                        
                    # Skip if already added
                    if display_name.lower() in added_skill_names:
                        continue
                    added_skill_names.add(display_name.lower())
                        
                    skill = models.Skill(
                        skill_name=display_name,
                        category=category
                    )
                    skills_to_add.append(skill)
            db.bulk_save_objects(skills_to_add)
            db.commit()
            print(f"Successfully seeded {len(skills_to_add)} skills.")
        else:
            print("Skills already seeded.")
            
        # 3. Seed Jobs
        print("Seeding jobs database...")
        existing_jobs_count = db.query(models.Job).count()
        if existing_jobs_count == 0:
            jobs_to_add = []
            for item in MOCK_JOBS:
                job = models.Job(
                    title=item["title"],
                    company_name=item["company_name"],
                    location=item["location"],
                    salary_min=item["salary_min"],
                    salary_max=item["salary_max"],
                    description=item["description"],
                    job_url=item["job_url"]
                )
                jobs_to_add.append(job)
            db.bulk_save_objects(jobs_to_add)
            db.commit()
            print(f"Successfully seeded {len(jobs_to_add)} mock jobs.")
        else:
            print("Jobs already seeded.")
            
        print("Database seeding completed successfully!")
    except Exception as e:
        db.rollback()
        print(f"Error seeding database: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    seed_database()
