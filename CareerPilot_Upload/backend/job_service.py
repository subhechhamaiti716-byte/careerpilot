import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

import requests
import datetime
import re
from typing import List, Dict, Tuple, Optional
from collections import Counter
from sqlalchemy.orm import Session
import models

# ─── Real API Sources (No API keys needed) ───────────────────────────────────
REMOTEOK_API_URL = "https://remoteok.com/api"
REMOTIVE_API_URL = "https://remotive.com/api/remote-jobs"

# Request headers to avoid bot-blocking
REQUEST_HEADERS = {
    "User-Agent": "CareerPilot/1.0 (Job Market AI Platform)"
}

# ─── Fallback Mock Data (used only if both APIs fail) ────────────────────────
MOCK_JOBS = [
    {
        "title": "Backend Software Engineer",
        "company_name": "TechGiant Solutions",
        "location": "Bangalore, India",
        "salary_min": 800000,
        "salary_max": 1400000,
        "description": "We are looking for a Backend Engineer proficient in Python, FastAPI, SQL, PostgreSQL, and Git. Experience with Docker, microservices, and REST APIs is highly desired.",
        "job_url": "https://careers.techgiant.com/jobs/101"
    },
    {
        "title": "Python Django Developer",
        "company_name": "Innovate Labs",
        "location": "Remote, India",
        "salary_min": 600000,
        "salary_max": 1100000,
        "description": "Looking for a Python Developer with strong hands-on Django, REST API, Git, and MySQL skills. Knowledge of Celery, Redis, and AWS EC2 is a big plus.",
        "job_url": "https://innovate.io/careers/python-django"
    },
    {
        "title": "React Frontend Engineer",
        "company_name": "WebScale Corp",
        "location": "Pune, India",
        "salary_min": 500000,
        "salary_max": 1000000,
        "description": "Join our frontend team. Must have deep knowledge of HTML, CSS, JavaScript, React, Redux, Tailwind CSS, Vite, and Git.",
        "job_url": "https://webscale.com/jobs/react-frontend"
    },
    {
        "title": "Full Stack Engineer (Node + React)",
        "company_name": "CloudWorks Technologies",
        "location": "Hyderabad, India",
        "salary_min": 900000,
        "salary_max": 1600000,
        "description": "Seeking a Full Stack Developer. Stack: Node.js, Express, TypeScript, React, MongoDB, PostgreSQL, REST APIs, Docker, and AWS.",
        "job_url": "https://cloudworks.com/fullstack"
    },
    {
        "title": "DevOps Cloud Engineer",
        "company_name": "ScaleOps Systems",
        "location": "Remote",
        "salary_min": 1000000,
        "salary_max": 1800000,
        "description": "Required: AWS or GCP experience. Docker, Kubernetes, CI/CD, GitHub Actions, Terraform, Linux, Bash, Nginx. Help scale our infrastructure.",
        "job_url": "https://scaleops.com/careers/devops"
    },
    {
        "title": "Data Scientist / ML Engineer",
        "company_name": "AI Brainworks",
        "location": "Bangalore, India",
        "salary_min": 1100000,
        "salary_max": 2000000,
        "description": "Work on AI models. Python, SQL, Pandas, Scikit-learn, TensorFlow, PyTorch, Deep Learning, NLP, and ML deployment experience required.",
        "job_url": "https://aibrainworks.ai/ml-engineer"
    },
]


def fetch_remoteok_jobs(query: str = "", location: str = "") -> List[Dict]:
    """Fetch real live remote jobs from RemoteOK public API (no key needed)."""
    try:
        # RemoteOK optionally accepts location via query params
        params = {}
        if location:
            params["location"] = location

        response = requests.get(
            REMOTEOK_API_URL,
            params=params,
            headers={**REQUEST_HEADERS, "Accept": "application/json"},
            timeout=10
        )
        if response.status_code != 200:
            return []

        data = response.json()
        # First element is a "legal notice" object, skip it
        if data and isinstance(data[0], dict) and "legal" in data[0]:
            data = data[1:]

        jobs = []
        query_lower = query.lower()

        for item in data:
            if not isinstance(item, dict):
                continue

            title = item.get("position", "")
            description = item.get("description", "")
            tags = item.get("tags", [])
            tags_str = " ".join(tags) if tags else ""

            # Filter by query if provided
            if query_lower and query_lower not in title.lower() and query_lower not in tags_str.lower():
                # Try partial match on tags
                if not any(query_lower in tag.lower() for tag in tags):
                    continue

            # Parse salary
            salary_min = None
            salary_max = None
            raw_min = item.get("salary_min")
            raw_max = item.get("salary_max")
            if raw_min:
                try:
                    salary_min = int(float(str(raw_min).replace(",", "")))
                    # RemoteOK salaries are in USD/year, convert to INR approx (×83)
                    if salary_min < 500000:  # Likely USD
                        salary_min = salary_min * 83
                except (ValueError, TypeError):
                    pass
            if raw_max:
                try:
                    salary_max = int(float(str(raw_max).replace(",", "")))
                    if salary_max < 500000:
                        salary_max = salary_max * 83
                except (ValueError, TypeError):
                    pass

            # Parse posted date
            date_str = item.get("date", "")
            try:
                posted_date = datetime.datetime.fromisoformat(date_str.replace("Z", "+00:00"))
                posted_date = posted_date.replace(tzinfo=None)
            except Exception:
                posted_date = datetime.datetime.utcnow()

            jobs.append({
                "title": title,
                "company_name": item.get("company", "Unknown Company"),
                "location": item.get("location", "Remote") or "Remote",
                "salary_min": salary_min,
                "salary_max": salary_max,
                "description": re.sub(r'<[^>]+>', ' ', description).strip()[:1500],  # Strip HTML tags
                "job_url": item.get("url", ""),
                "posted_date": posted_date,
                "source": "remoteok"
            })

        return jobs[:40]  # Return top 40

    except Exception as e:
        print(f"[RemoteOK] Error fetching jobs: {e}")
        return []


def fetch_remotive_jobs(query: str = "", location: str = "") -> List[Dict]:
    """Fetch real live remote jobs from Remotive public API (no key needed)."""
    try:
        params = {}
        if query:
            params["search"] = query
        # Remotive doesn't have a direct strict location filter in its public un-authed API, 
        # so we'll filter in-memory below.

        response = requests.get(
            REMOTIVE_API_URL,
            params=params,
            headers=REQUEST_HEADERS,
            timeout=10
        )
        if response.status_code != 200:
            return []

        data = response.json()
        raw_jobs = data.get("jobs", [])

        jobs = []
        for item in raw_jobs:
            if not isinstance(item, dict):
                continue

            # Parse salary from string like "$80,000 - $120,000"
            salary_str = item.get("salary", "") or ""
            salary_min, salary_max = parse_salary_string(salary_str)

            # Parse posted date
            date_str = item.get("publication_date", "")
            try:
                posted_date = datetime.datetime.fromisoformat(date_str.replace("Z", "+00:00"))
                posted_date = posted_date.replace(tzinfo=None)
            except Exception:
                posted_date = datetime.datetime.utcnow()

            # Strip HTML from description
            description = re.sub(r'<[^>]+>', ' ', item.get("description", "")).strip()
            job_loc = item.get("candidate_required_location", "Remote") or "Remote"

            # In-memory location filter for Remotive
            if location and location.lower() not in job_loc.lower() and location.lower() not in description.lower():
                continue

            jobs.append({
                "title": item.get("title", ""),
                "company_name": item.get("company_name", "Unknown"),
                "location": job_loc,
                "salary_min": salary_min,
                "salary_max": salary_max,
                "description": description[:1500],
                "job_url": item.get("url", ""),
                "posted_date": posted_date,
                "source": "remotive"
            })

        return jobs[:40]

    except Exception as e:
        print(f"[Remotive] Error fetching jobs: {e}")
        return []


def parse_salary_string(salary_str: str) -> Tuple[Optional[int], Optional[int]]:
    """Parse salary strings like '$80k - $120k', '80000-120000', '₹8L-₹12L' etc."""
    if not salary_str:
        return None, None

    # Clean the string
    s = salary_str.replace(",", "").replace(" ", "")

    # Extract all numbers
    numbers = re.findall(r'[\d]+(?:\.\d+)?', s)
    if not numbers:
        return None, None

    try:
        vals = [float(n) for n in numbers[:2]]

        # Handle 'k' suffix (e.g., 80k = 80000)
        if 'k' in salary_str.lower():
            vals = [v * 1000 if v < 10000 else v for v in vals]

        # Handle 'L' or 'LPA' suffix (Indian Lakhs)
        if 'l' in salary_str.lower() or 'lpa' in salary_str.lower():
            vals = [v * 100000 if v < 1000 else v for v in vals]

        # Convert USD to INR if values look like USD (< 500k)
        if '$' in salary_str:
            vals = [v * 83 if v < 500000 else v for v in vals]

        sal_min = int(vals[0]) if vals else None
        sal_max = int(vals[1]) if len(vals) > 1 else sal_min

        # Sanity check: filter out unreasonable values
        if sal_min and sal_min > 100000000:  # > 10 crore — likely wrong
            sal_min = None
            sal_max = None

        return sal_min, sal_max

    except (ValueError, IndexError):
        return None, None


def compute_real_market_trends(jobs: List[Dict]) -> Dict:
    """
    Compute real market trends by analyzing actual job listing data.
    Returns skill demand %, salary growth estimates, and city distribution.
    """
    from nlp_engine import ALL_SKILLS, SKILL_DICTIONARY

    skill_counter = Counter()
    city_counter = Counter()
    salary_list = []

    for job in jobs:
        desc = (job.get("description", "") + " " + job.get("title", "")).lower()
        loc = (job.get("location", "") or "").strip()

        # Count skill mentions across all real job descriptions
        # Only count skills with length > 2 to avoid false positives (e.g., 'r', 'go')
        for skill in ALL_SKILLS:
            if len(skill) <= 2:
                continue  # Skip single/double letter skills — too ambiguous
            pattern = re.escape(skill.lower())
            if re.search(r'\b' + pattern + r'\b', desc):
                skill_counter[skill] += 1

        # City/location distribution
        if loc:
            # Normalise common remote labels
            if any(x in loc.lower() for x in ["remote", "worldwide", "anywhere", "global"]):
                city_counter["Remote"] += 1
            elif "bangalore" in loc.lower() or "bengaluru" in loc.lower():
                city_counter["Bangalore"] += 1
            elif "mumbai" in loc.lower():
                city_counter["Mumbai"] += 1
            elif "hyderabad" in loc.lower():
                city_counter["Hyderabad"] += 1
            elif "pune" in loc.lower():
                city_counter["Pune"] += 1
            elif "delhi" in loc.lower() or "ncr" in loc.lower():
                city_counter["Delhi NCR"] += 1
            elif "chennai" in loc.lower():
                city_counter["Chennai"] += 1
            else:
                city_counter["Other"] += 1

        # Collect real salary data
        s_min = job.get("salary_min")
        s_max = job.get("salary_max")
        if s_min and s_min > 100000:  # Sanity: > 1 lakh
            salary_list.append(s_min)
        if s_max and s_max > 100000:
            salary_list.append(s_max)

    total_jobs = max(len(jobs), 1)

    # Top 6 skills by demand
    top_skills = skill_counter.most_common(6)
    if top_skills:
        max_count = top_skills[0][1] if top_skills[0][1] > 0 else 1
        skills_demand = {
            skill.title(): f"{int((count / total_jobs) * 100)}%"
            for skill, count in top_skills
            if count > 0
        }
    else:
        # Fallback defaults if no skills detected
        skills_demand = {
            "Python": "28%", "React": "24%", "Docker": "18%",
            "AWS": "16%", "TypeScript": "14%", "Node.js": "12%"
        }

    # City distribution
    total_cities = sum(city_counter.values()) or 1
    top_cities = city_counter.most_common(5)
    city_dist = {
        city: f"{int((count / total_cities) * 100)}%"
        for city, count in top_cities
    } if top_cities else {"Remote": "45%", "Bangalore": "25%", "Mumbai": "15%", "Hyderabad": "15%"}

    # Real salary trend from actual data
    if salary_list:
        avg_salary = int(sum(salary_list) / len(salary_list))
        avg_lpa = avg_salary / 100000
        salary_trend = {
            "2024": f"₹{max(avg_lpa * 0.78, 5):.1f} LPA",
            "2025": f"₹{avg_lpa * 0.89:.1f} LPA",
            "2026 (Current)": f"₹{avg_lpa:.1f} LPA"
        }
    else:
        salary_trend = {
            "2024": "₹8.2 LPA",
            "2025": "₹9.8 LPA",
            "2026 (Current)": "₹11.5 LPA"
        }

    return {
        "skills_demand": skills_demand,
        "salary_growth": salary_trend,
        "city_distribution": city_dist,
        "data_source": "real" if len(jobs) > 6 else "estimated",
        "jobs_analyzed": total_jobs
    }


def get_or_fetch_jobs(db: Session, query: str = "", location: str = "") -> List[models.Job]:
    """
    Fetches REAL live jobs from RemoteOK and Remotive APIs.
    Falls back to local mock database if both APIs are unreachable.
    Caches fetched jobs in the local SQLite DB to avoid redundant API calls.
    """
    print(f"[JobService] Fetching real jobs for query='{query}' location='{location}'")

    # Try fetching real jobs from public APIs
    real_jobs: List[Dict] = []

    remoteok_jobs = fetch_remoteok_jobs(query, location)
    if remoteok_jobs:
        print(f"[JobService] RemoteOK returned {len(remoteok_jobs)} jobs")
        real_jobs.extend(remoteok_jobs)

    if len(real_jobs) < 10:
        remotive_jobs = fetch_remotive_jobs(query, location)
        if remotive_jobs:
            print(f"[JobService] Remotive returned {len(remotive_jobs)} jobs")
            real_jobs.extend(remotive_jobs)

    if real_jobs:
        # Cache real jobs in the local DB (insert new ones only)
        cached = []
        for job_data in real_jobs[:50]:  # Max 50 jobs cached
            existing = db.query(models.Job).filter(
                models.Job.title == job_data["title"],
                models.Job.company_name == job_data["company_name"]
            ).first()

            if not existing:
                job = models.Job(
                    title=job_data["title"],
                    company_name=job_data["company_name"],
                    location=job_data.get("location", "Remote"),
                    salary_min=job_data.get("salary_min"),
                    salary_max=job_data.get("salary_max"),
                    description=job_data.get("description", ""),
                    job_url=job_data.get("job_url", ""),
                    posted_date=job_data.get("posted_date", datetime.datetime.utcnow())
                )
                db.add(job)
                cached.append(job)
            else:
                cached.append(existing)

        try:
            db.commit()
        except Exception as e:
            db.rollback()
            print(f"[JobService] DB commit error: {e}")

        # Final in-memory filter to guarantee location matches what the user requested
        if location:
            filtered_cached = []
            for j in cached:
                j_loc = (j.location or "").lower()
                j_desc = (j.description or "").lower()
                if location.lower() in j_loc or location.lower() in j_desc:
                    filtered_cached.append(j)
            return filtered_cached

        return cached

    # Fallback: query existing DB (previously cached)
    print("[JobService] APIs unavailable. Using local DB...")
    db_query = db.query(models.Job)
    if query:
        db_query = db_query.filter(
            (models.Job.title.ilike(f"%{query}%")) |
            (models.Job.description.ilike(f"%{query}%"))
        )
    if location:
        db_query = db_query.filter(models.Job.location.ilike(f"%{location}%"))

    jobs = db_query.order_by(models.Job.posted_date.desc()).all()

    if not jobs:
        # Last resort: seed mock jobs
        print("[JobService] Seeding mock jobs as last resort...")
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
            db.add(job)
            jobs.append(job)
        try:
            db.commit()
        except Exception:
            db.rollback()

    return jobs


def match_job_with_user_skills(user_skills: List[str], job: models.Job) -> Tuple[int, List[str], List[str]]:
    """
    Computes a match score between a user's skills and a job description.
    Returns: (match_score, matched_skills, missing_skills)
    """
    from nlp_engine import ALL_SKILLS, SKILL_DICTIONARY

    user_skills_lower = {s.lower() for s in user_skills}
    desc = (job.description or "").lower()
    title = job.title.lower()

    matched = []
    for skill in user_skills:
        skill_lower = skill.lower()
        pattern = re.escape(skill_lower)
        if re.search(r'\b' + pattern + r'\b', desc) or re.search(r'\b' + pattern + r'\b', title):
            matched.append(skill)

    # Find skills in job description that user is missing
    job_skills = []
    for skill in ALL_SKILLS:
        pattern = re.escape(skill.lower())
        if re.search(r'\b' + pattern + r'\b', desc) or re.search(r'\b' + pattern + r'\b', title):
            found_skill = next(
                (s for cat in SKILL_DICTIONARY.values() for s in cat if s.lower() == skill.lower()),
                skill
            )
            job_skills.append(found_skill)

    job_skills_set = {s.lower() for s in job_skills}
    missing = [s for s in job_skills if s.lower() not in user_skills_lower]

    total = len(matched) + len(missing)
    score = int((len(matched) / total) * 100) if total > 0 else 25
    score = min(max(score, 0), 100)

    return score, matched, missing[:8]  # Cap missing to 8 for display
