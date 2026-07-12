import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

import re
import fitz  # PyMuPDF
import spacy
from typing import List, Dict, Tuple, Set
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

# Define a comprehensive skill dictionary classified by categories
SKILL_DICTIONARY = {
    "languages": [
        "python", "javascript", "typescript", "java", "c++", "c#", "ruby", "go", "golang", 
        "rust", "php", "swift", "kotlin", "scala", "r", "dart", "html", "css", "sql", "bash"
    ],
    "backend": [
        "fastapi", "django", "flask", "node.js", "nodejs", "express", "spring boot", "spring", 
        "nest.js", "nestjs", "laravel", "asp.net", "graphql", "rest api", "restful api", "apis", 
        "microservices", "gRPC", "websockets", "redis", "celery", "rabbitmq", "kafka"
    ],
    "frontend": [
        "react", "react.js", "reactjs", "vue", "vue.js", "vuejs", "angular", "next.js", "nextjs", 
        "nuxt.js", "svelte", "tailwind", "tailwindcss", "bootstrap", "sass", "less", "redux", 
        "context api", "html5", "css3", "jquery", "webpack", "vite"
    ],
    "database": [
        "postgresql", "postgres", "mysql", "mongodb", "sqlite", "mariadb", "oracle", "mssql", 
        "sql server", "dynamodb", "redis", "neo4j", "cassandra", "firebase", "firestore"
    ],
    "devops_cloud": [
        "docker", "kubernetes", "k8s", "aws", "amazon web services", "gcp", "google cloud", 
        "azure", "ci/cd", "github actions", "gitlab ci", "jenkins", "terraform", "ansible", 
        "nginx", "apache", "linux", "serverless", "cloudformation", "prometheus", "grafana"
    ],
    "data_ai": [
        "pandas", "numpy", "scikit-learn", "sklearn", "tensorflow", "pytorch", "keras", 
        "machine learning", "deep learning", "nlp", "natural language processing", 
        "data analyst", "data science", "tableau", "powerbi", "power bi", "excel", "spark", 
        "hadoop", "scipy", "matplotlib", "seaborn"
    ],
    "mobile_design": [
        "flutter", "react native", "swiftui", "jetpack compose", "figma", "adobe xd", 
        "photoshop", "illustrator", "wireframing", "ui/ux", "user interface"
    ],
    "tools_concepts": [
        "git", "github", "gitlab", "jira", "agile", "scrum", "oop", "system design", 
        "unit testing", "jest", "pytest", "docker-compose", "postman", "oauth"
    ]
}

# Flatten skill list for matching
ALL_SKILLS = []
for cat, skills in SKILL_DICTIONARY.items():
    ALL_SKILLS.extend(skills)
ALL_SKILLS = sorted(list(set(ALL_SKILLS)), key=len, reverse=True)

# Key skills per target career role
ROLE_SKILLS = {
    "Backend Developer": [
        "python", "javascript", "go", "golang", "java", "fastapi", "django", "flask", 
        "node.js", "nodejs", "express", "sql", "postgresql", "mysql", "mongodb", 
        "redis", "rest api", "apis", "microservices", "docker", "git"
    ],
    "Frontend Developer": [
        "javascript", "typescript", "html", "css", "react", "react.js", "reactjs", "vue", 
        "angular", "next.js", "nextjs", "tailwind", "tailwindcss", "bootstrap", "sass", 
        "redux", "git", "webpack", "vite", "ui/ux", "figma"
    ],
    "Fullstack Developer": [
        "javascript", "typescript", "html", "css", "react", "node.js", "nodejs", 
        "express", "sql", "postgresql", "mongodb", "rest api", "apis", "docker", "git", 
        "next.js", "tailwind", "aws"
    ],
    "DevOps Engineer": [
        "docker", "kubernetes", "k8s", "aws", "gcp", "azure", "ci/cd", "github actions", 
        "jenkins", "terraform", "ansible", "linux", "nginx", "bash", "git", "prometheus"
    ],
    "Data Analyst": [
        "python", "sql", "postgresql", "mysql", "pandas", "numpy", "excel", "tableau", 
        "powerbi", "power bi", "statistics", "data science", "git"
    ],
    "Data Scientist": [
        "python", "sql", "pandas", "numpy", "scikit-learn", "sklearn", "tensorflow", 
        "pytorch", "machine learning", "deep learning", "nlp", "statistics", "git", "spark"
    ],
    "Mobile Developer": [
        "javascript", "typescript", "swift", "kotlin", "java", "dart", "flutter", 
        "react native", "ios", "android", "git", "figma"
    ],
    "UI/UX Designer": [
        "figma", "adobe xd", "photoshop", "illustrator", "wireframing", "ui/ux", 
        "user interface", "user research", "html", "css"
    ]
}

# Average salary range for roles in INR (LPA - Lakhs Per Annum)
ROLE_SALARIES = {
    "Backend Developer": (6, 18),
    "Frontend Developer": (5, 15),
    "Fullstack Developer": (7, 22),
    "DevOps Engineer": (8, 20),
    "Data Analyst": (4, 12),
    "Data Scientist": (8, 25),
    "Mobile Developer": (6, 17),
    "UI/UX Designer": (4, 14)
}

# Demand levels
ROLE_DEMAND = {
    "Backend Developer": "High",
    "Frontend Developer": "High",
    "Fullstack Developer": "Very High",
    "DevOps Engineer": "High",
    "Data Analyst": "Medium",
    "Data Scientist": "High",
    "Mobile Developer": "Medium",
    "UI/UX Designer": "Medium"
}

# Skill learning roadmaps mapping
SKILL_ROADMAP_STEPS = {
    "docker": {
        "title": "Learn Docker Containerization",
        "desc": "Understand containerization, write Dockerfiles, manage volumes and networks, use docker-compose.",
        "time": "1-2 weeks"
    },
    "kubernetes": {
        "title": "Learn Kubernetes (K8s)",
        "desc": "Learn Pods, Deployments, Services, ConfigMaps, Secrets, Ingress, and scale container apps.",
        "time": "3 weeks"
    },
    "aws": {
        "title": "Master AWS Cloud Services",
        "desc": "Learn EC2, S3, RDS, Lambda, IAM, VPC, and deploy backend apps to the cloud.",
        "time": "3-4 weeks"
    },
    "gcp": {
        "title": "Learn Google Cloud Platform",
        "desc": "Learn Compute Engine, Cloud Storage, Cloud Run, GKE, and IAM basics.",
        "time": "2-3 weeks"
    },
    "azure": {
        "title": "Learn Microsoft Azure Cloud",
        "desc": "Learn App Services, Blob Storage, Azure VMs, and Azure DevOps integration.",
        "time": "2-3 weeks"
    },
    "terraform": {
        "title": "Learn Infrastructure as Code (Terraform)",
        "desc": "Write Terraform configurations, provision cloud resources, and manage state files.",
        "time": "2 weeks"
    },
    "ci/cd": {
        "title": "Setup CI/CD Pipelines",
        "desc": "Automate tests and deployments using GitHub Actions, GitLab CI, or Jenkins.",
        "time": "1-2 weeks"
    },
    "python": {
        "title": "Learn Python Programming",
        "desc": "Master basics, OOP, standard libraries, virtual environments, and package managers.",
        "time": "2 weeks"
    },
    "javascript": {
        "title": "Master Modern JavaScript (ES6+)",
        "desc": "Learn closures, promises, async/await, DOM manipulation, and browser APIs.",
        "time": "2 weeks"
    },
    "typescript": {
        "title": "Learn TypeScript",
        "desc": "Learn static types, interfaces, generics, compilation, and integration with frameworks.",
        "time": "1 week"
    },
    "react": {
        "title": "Learn React.js Frontend Framework",
        "desc": "Understand Components, State, Props, Hooks (useState, useEffect), and routing.",
        "time": "3 weeks"
    },
    "next.js": {
        "title": "Master Next.js App Router",
        "desc": "Server-side rendering (SSR), Static generation (SSG), file-based routing, server components.",
        "time": "2 weeks"
    },
    "node.js": {
        "title": "Learn Node.js & Express",
        "desc": "Build server-side applications, handle HTTP requests, write middleware, connect to databases.",
        "time": "2 weeks"
    },
    "fastapi": {
        "title": "Learn FastAPI & APIs",
        "desc": "Write async endpoints, handle query/path params, integrate Pydantic models, and auto-doc API.",
        "time": "1 week"
    },
    "django": {
        "title": "Learn Django Framework",
        "desc": "Learn MVC pattern, ORM, Django Admin, Auth, REST Framework (DRF), and serializers.",
        "time": "3 weeks"
    },
    "sql": {
        "title": "Master SQL & Databases",
        "desc": "Write queries, joins, aggregates, indexes, transactions, and optimize database schemas.",
        "time": "2 weeks"
    },
    "postgresql": {
        "title": "Learn PostgreSQL Administration & Queries",
        "desc": "Configure PostgreSQL, manage schemas, backups, indexing, and complex trigger logic.",
        "time": "1 week"
    },
    "mongodb": {
        "title": "Learn NoSQL MongoDB",
        "desc": "Understand document-based DBs, CRUD operations, aggregations, and Mongoose ODM.",
        "time": "1-2 weeks"
    },
    "redis": {
        "title": "Learn Redis Caching",
        "desc": "Learn caching strategies, key-value data structures, pub/sub messaging, and session stores.",
        "time": "1 week"
    },
    "pandas": {
        "title": "Data Analysis with Pandas & Numpy",
        "desc": "Dataframes, Series, filtering, grouping, clean data, parse CSV/JSON, numerical computing.",
        "time": "2 weeks"
    },
    "machine learning": {
        "title": "Learn Machine Learning (scikit-learn)",
        "desc": "Supervised/Unsupervised models, regression, classification, clustering, hyperparameter tuning.",
        "time": "4 weeks"
    },
    "deep learning": {
        "title": "Learn Deep Learning (TensorFlow/PyTorch)",
        "desc": "Neural networks, CNNs, RNNs, training, validation, transfer learning, and model serving.",
        "time": "4 weeks"
    },
    "figma": {
        "title": "Learn UI Design with Figma",
        "desc": "Figma layout, components, auto-layout, prototyping, user-testing and handoff to dev.",
        "time": "2 weeks"
    },
    "git": {
        "title": "Master Version Control (Git/GitHub)",
        "desc": "Branching, merging, pull requests, resolving conflicts, rebase, and staging workflows.",
        "time": "3-5 days"
    }
}

nlp = None

def load_spacy_model():
    global nlp
    if nlp is None:
        try:
            nlp = spacy.load("en_core_web_sm")
        except Exception:
            # Fallback if model not downloaded
            import subprocess
            subprocess.run(["python", "-m", "spacy", "download", "en_core_web_sm"])
            nlp = spacy.load("en_core_web_sm")
    return nlp

def extract_text_from_pdf(pdf_path: str) -> str:
    """Extract raw text from a PDF resume using PyMuPDF."""
    text = ""
    try:
        doc = fitz.open(pdf_path)
        for page in doc:
            text += page.get_text()
    except Exception as e:
        print(f"Error reading PDF: {e}")
    return text

def parse_resume_details(text: str) -> Tuple[List[str], str, int]:
    """
    Parses resume text to extract:
    1. Extracted Skills list
    2. Approximate experience years (string representation)
    3. Resume overall score (0-100)
    """
    load_spacy_model()
    
    # 1. Skill Extraction using keyword boundaries & NLP normalization
    text_lower = text.lower()
    extracted_skills = []
    
    for skill in ALL_SKILLS:
        # Match exact word/phrase boundary to avoid partial matches (e.g. matching "go" inside "good")
        # Handle special characters in skills like c++, c#, .net, next.js
        pattern = re.escape(skill)
        # Use regex lookarounds to enforce word boundaries
        if re.search(r'\b' + pattern + r'\b', text_lower):
            # Map standard name back
            # Find the original capitalised case from the config
            found_skill = next((s for cat in SKILL_DICTIONARY.values() for s in cat if s.lower() == skill), skill)
            extracted_skills.append(found_skill)
            
    extracted_skills = sorted(list(set(extracted_skills)))
    
    # 2. Experience Extraction
    experience_years = "Entry Level (< 1 year)"
    exp_matches = re.findall(r'\b(\d+)\+?\s*(years?|yrs?)\b', text_lower)
    if exp_matches:
        years = max([int(m[0]) for m in exp_matches])
        if years >= 5:
            experience_years = f"Senior Level ({years}+ years)"
        elif years >= 2:
            experience_years = f"Mid Level ({years} years)"
        else:
            experience_years = f"Junior Level ({years} year)"
            
    # 3. Resume Scoring logic (out of 100)
    # Breakdown:
    # - Skill volume (up to 40 points)
    # - Education section present (up to 20 points)
    # - Project section present (up to 20 points)
    # - Contact details present (up to 20 points)
    score = 0
    
    # Skills score
    num_skills = len(extracted_skills)
    score += min(num_skills * 4, 40)
    
    # Section matching
    if any(kw in text_lower for kw in ["education", "degree", "university", "btech", "mtech", "b.sc", "bachelor", "master"]):
        score += 20
    if any(kw in text_lower for kw in ["projects", "personal projects", "portfolio", "experience", "work history"]):
        score += 20
    if any(kw in text_lower for kw in ["email", "phone", "contact", "linkedin", "github.com"]):
        score += 20
        
    return extracted_skills, experience_years, score

def calculate_role_matches(user_skills: List[str]) -> List[Dict]:
    """
    Computes matching scores for each role based on user skills.
    Uses TF-IDF and Cosine Similarity.
    """
    if not user_skills:
        return []
        
    user_skills_lower = [s.lower() for s in user_skills]
    user_skills_text = " ".join(user_skills_lower)
    
    matches = []
    
    for role_name, required_skills in ROLE_SKILLS.items():
        role_skills_text = " ".join(required_skills)
        
        # Vectorize user skills and role skills
        vectorizer = TfidfVectorizer()
        try:
            tfidf = vectorizer.fit_transform([user_skills_text, role_skills_text])
            similarity = cosine_similarity(tfidf[0:1], tfidf[1:2])[0][0]
            # Convert to 0-100 scale and apply custom weights (intersection counts)
            intersection = set(user_skills_lower).intersection(set(required_skills))
            weight = len(intersection) / len(required_skills)
            
            # Blend cosine similarity and percentage match
            match_score = int((similarity * 0.4 + weight * 0.6) * 100)
            match_score = min(max(match_score, 0), 100)
        except Exception:
            # Fallback
            intersection = set(user_skills_lower).intersection(set(required_skills))
            match_score = int((len(intersection) / len(required_skills)) * 100) if required_skills else 0
            
        sal_min, sal_max = ROLE_SALARIES.get(role_name, (5, 12))
        demand = ROLE_DEMAND.get(role_name, "Medium")
        
        matches.append({
            "role": role_name,
            "match_score": match_score,
            "salary_range": f"₹{sal_min}L - ₹{sal_max}L PA",
            "demand_level": demand
        })
        
    # Sort by match score descending
    matches = sorted(matches, key=lambda x: x["match_score"], reverse=True)
    return matches

def perform_skill_gap_analysis(user_skills: List[str], target_role: str) -> List[str]:
    """Finds missing skills for a target career role."""
    user_skills_set = {s.lower() for s in user_skills}
    required_skills = ROLE_SKILLS.get(target_role, [])
    
    missing_skills = []
    for skill in required_skills:
        if skill.lower() not in user_skills_set:
            # Find the original capitalised case
            found_skill = next((s for cat in SKILL_DICTIONARY.values() for s in cat if s.lower() == skill), skill)
            missing_skills.append(found_skill)
            
    return missing_skills

def generate_roadmap_steps(missing_skills: List[str]) -> List[Dict]:
    """Generates standard learning roadmap steps based on missing skills."""
    steps = []
    
    # If no missing skills, give standard career progress steps
    if not missing_skills:
        return [
            {
                "step_title": "Build a Portfolio Project",
                "skill_name": "System Design",
                "status": "Pending",
                "estimated_time": "2 weeks",
                "desc": "Design a complete end-to-end cloud-deployed system architecture showcasing your skills."
            },
            {
                "step_title": "Practice System Design Questions",
                "skill_name": "System Design",
                "status": "Pending",
                "estimated_time": "1 week",
                "desc": "Solve architectural scenarios (scalability, caching, database indexing)."
            }
        ]
        
    for skill in missing_skills:
        skill_lower = skill.lower()
        if skill_lower in SKILL_ROADMAP_STEPS:
            info = SKILL_ROADMAP_STEPS[skill_lower]
            steps.append({
                "step_title": info["title"],
                "skill_name": skill,
                "status": "Pending",
                "estimated_time": info["time"],
                "desc": info["desc"]
            })
        else:
            steps.append({
                "step_title": f"Learn {skill}",
                "skill_name": skill,
                "status": "Pending",
                "estimated_time": "1 week",
                "desc": f"Explore core fundamentals, documentations, and build a mini project using {skill}."
            })
            
    return steps
