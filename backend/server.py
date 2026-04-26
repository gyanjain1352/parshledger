from fastapi import FastAPI, APIRouter, HTTPException, Depends, Header
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os, logging, json, io, re, jwt
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import List, Optional, Literal
import uuid
from datetime import datetime, timezone, timedelta, date
import bcrypt

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_SECRET = os.environ['JWT_SECRET']
JWT_ALG = "HS256"
JWT_EXP_DAYS = 30

app = FastAPI(title="ParshLedger API")
api = APIRouter(prefix="/api")

# ---------- helpers ----------
def now_utc():
    return datetime.now(timezone.utc)

def hash_pw(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()

def verify_pw(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode(), hashed.encode())
    except Exception:
        return False

def make_token(user_id: str) -> str:
    payload = {"sub": user_id, "exp": now_utc() + timedelta(days=JWT_EXP_DAYS), "iat": now_utc()}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)

async def get_current_user(authorization: Optional[str] = Header(None)) -> dict:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing token")
    token = authorization.split(" ", 1)[1]
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALG])
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid token")
    user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user

# ---------- models ----------
class RegisterIn(BaseModel):
    name: str
    email: EmailStr
    password: str

class LoginIn(BaseModel):
    email: EmailStr
    password: str

class TxnType(BaseModel):
    pass

class TxnIn(BaseModel):
    type: Literal["expense", "income", "transfer", "advance"]
    amount: float
    category: str
    payment_mode: Literal["cash", "upi", "bank", "card"]
    notes: Optional[str] = ""
    person: Optional[str] = ""
    date: Optional[str] = None  # ISO

class Txn(TxnIn):
    id: str
    user_id: str
    created_at: str

class AdvanceIn(BaseModel):
    client_name: str
    project_name: Optional[str] = ""
    total_amount: float
    advance_received: float = 0
    due_date: Optional[str] = None
    status: Literal["pending", "partial", "cleared"] = "pending"
    notes: Optional[str] = ""

class ReminderIn(BaseModel):
    title: str
    amount: Optional[float] = 0
    due_date: str
    type: Literal["payment", "emi", "bill", "rent", "followup"] = "payment"
    notes: Optional[str] = ""
    done: bool = False

class VoiceParseIn(BaseModel):
    text: str

# ---------- auth ----------
@api.post("/auth/register")
async def register(body: RegisterIn):
    existing = await db.users.find_one({"email": body.email.lower()})
    if existing:
        raise HTTPException(400, "Email already registered")
    user_id = str(uuid.uuid4())
    doc = {
        "id": user_id,
        "name": body.name,
        "email": body.email.lower(),
        "password": hash_pw(body.password),
        "created_at": now_utc().isoformat(),
    }
    await db.users.insert_one(doc)
    return {"token": make_token(user_id), "user": {"id": user_id, "name": body.name, "email": body.email.lower()}}

@api.post("/auth/login")
async def login(body: LoginIn):
    u = await db.users.find_one({"email": body.email.lower()})
    if not u or not verify_pw(body.password, u["password"]):
        raise HTTPException(401, "Invalid credentials")
    return {"token": make_token(u["id"]), "user": {"id": u["id"], "name": u["name"], "email": u["email"]}}

@api.get("/auth/me")
async def me(user=Depends(get_current_user)):
    return user

# ---------- transactions ----------
@api.post("/transactions")
async def create_txn(body: TxnIn, user=Depends(get_current_user)):
    txn = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "type": body.type,
        "amount": float(body.amount),
        "category": body.category,
        "payment_mode": body.payment_mode,
        "notes": body.notes or "",
        "person": body.person or "",
        "date": body.date or now_utc().isoformat(),
        "created_at": now_utc().isoformat(),
    }
    await db.transactions.insert_one(dict(txn))
    return txn

@api.get("/transactions")
async def list_txns(
    user=Depends(get_current_user),
    type: Optional[str] = None,
    category: Optional[str] = None,
    payment_mode: Optional[str] = None,
    person: Optional[str] = None,
    period: Optional[str] = None,  # today | week | month
    limit: int = 500,
):
    q = {"user_id": user["id"]}
    if type: q["type"] = type
    if category: q["category"] = category
    if payment_mode: q["payment_mode"] = payment_mode
    if person: q["person"] = {"$regex": person, "$options": "i"}
    if period:
        now = now_utc()
        if period == "today":
            start = now.replace(hour=0, minute=0, second=0, microsecond=0)
        elif period == "week":
            start = now - timedelta(days=7)
        elif period == "month":
            start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        else:
            start = None
        if start:
            q["date"] = {"$gte": start.isoformat()}
    rows = await db.transactions.find(q, {"_id": 0}).sort("date", -1).to_list(limit)
    return rows

@api.delete("/transactions/{txn_id}")
async def delete_txn(txn_id: str, user=Depends(get_current_user)):
    res = await db.transactions.delete_one({"id": txn_id, "user_id": user["id"]})
    if res.deleted_count == 0:
        raise HTTPException(404, "Not found")
    return {"ok": True}

@api.put("/transactions/{txn_id}")
async def update_txn(txn_id: str, body: TxnIn, user=Depends(get_current_user)):
    upd = {k: v for k, v in body.model_dump().items() if v is not None}
    res = await db.transactions.update_one({"id": txn_id, "user_id": user["id"]}, {"$set": upd})
    if res.matched_count == 0:
        raise HTTPException(404, "Not found")
    doc = await db.transactions.find_one({"id": txn_id}, {"_id": 0})
    return doc

# ---------- dashboard ----------
@api.get("/dashboard/summary")
async def dashboard(user=Depends(get_current_user)):
    rows = await db.transactions.find({"user_id": user["id"]}, {"_id": 0}).to_list(5000)
    now = now_utc()
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0).isoformat()
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0).isoformat()

    today_spent = sum(r["amount"] for r in rows if r["type"] == "expense" and r["date"] >= today_start)
    today_received = sum(r["amount"] for r in rows if r["type"] in ("income", "advance") and r["date"] >= today_start)
    month_expense = sum(r["amount"] for r in rows if r["type"] == "expense" and r["date"] >= month_start)
    month_income = sum(r["amount"] for r in rows if r["type"] in ("income", "advance") and r["date"] >= month_start)

    bal = {"cash": 0.0, "upi": 0.0, "bank": 0.0, "card": 0.0}
    for r in rows:
        sign = 1 if r["type"] in ("income", "advance") else -1
        if r["type"] == "transfer":
            sign = 0
        bal[r["payment_mode"]] = bal.get(r["payment_mode"], 0) + sign * r["amount"]
    total_balance = sum(bal.values())

    advances = await db.advances.find({"user_id": user["id"], "status": {"$ne": "cleared"}}, {"_id": 0}).to_list(500)
    pending = sum(max(0, a["total_amount"] - a.get("advance_received", 0)) for a in advances)

    # weekly expense (last 7 days)
    weekly = []
    for i in range(6, -1, -1):
        d = (now - timedelta(days=i)).replace(hour=0, minute=0, second=0, microsecond=0)
        d_end = d + timedelta(days=1)
        amt = sum(r["amount"] for r in rows if r["type"] == "expense" and d.isoformat() <= r["date"] < d_end.isoformat())
        weekly.append({"day": d.strftime("%a"), "amount": round(amt, 2)})

    # category breakdown (this month, expenses)
    cat = {}
    for r in rows:
        if r["type"] == "expense" and r["date"] >= month_start:
            cat[r["category"]] = cat.get(r["category"], 0) + r["amount"]
    category_breakdown = [{"category": k, "amount": round(v, 2)} for k, v in sorted(cat.items(), key=lambda x: -x[1])]

    # monthly compare (last 6 months)
    monthly = []
    for i in range(5, -1, -1):
        m = (now.replace(day=1) - timedelta(days=i*30)).replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        # compute next month
        if m.month == 12:
            n = m.replace(year=m.year+1, month=1)
        else:
            n = m.replace(month=m.month+1)
        inc = sum(r["amount"] for r in rows if r["type"] in ("income","advance") and m.isoformat() <= r["date"] < n.isoformat())
        exp = sum(r["amount"] for r in rows if r["type"] == "expense" and m.isoformat() <= r["date"] < n.isoformat())
        monthly.append({"month": m.strftime("%b"), "income": round(inc,2), "expense": round(exp,2)})

    return {
        "today_spent": round(today_spent, 2),
        "today_received": round(today_received, 2),
        "month_expense": round(month_expense, 2),
        "month_income": round(month_income, 2),
        "total_balance": round(total_balance, 2),
        "balances": {k: round(v, 2) for k, v in bal.items()},
        "pending_receivables": round(pending, 2),
        "weekly_expense": weekly,
        "category_breakdown": category_breakdown,
        "monthly_compare": monthly,
    }

# ---------- advances ----------
@api.post("/advances")
async def create_adv(body: AdvanceIn, user=Depends(get_current_user)):
    doc = {"id": str(uuid.uuid4()), "user_id": user["id"], **body.model_dump(), "created_at": now_utc().isoformat()}
    await db.advances.insert_one(dict(doc))
    return doc

@api.get("/advances")
async def list_adv(user=Depends(get_current_user)):
    return await db.advances.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(500)

@api.put("/advances/{adv_id}")
async def update_adv(adv_id: str, body: AdvanceIn, user=Depends(get_current_user)):
    res = await db.advances.update_one({"id": adv_id, "user_id": user["id"]}, {"$set": body.model_dump()})
    if res.matched_count == 0: raise HTTPException(404, "Not found")
    return await db.advances.find_one({"id": adv_id}, {"_id": 0})

@api.delete("/advances/{adv_id}")
async def delete_adv(adv_id: str, user=Depends(get_current_user)):
    await db.advances.delete_one({"id": adv_id, "user_id": user["id"]})
    return {"ok": True}

# ---------- reminders ----------
@api.post("/reminders")
async def create_rem(body: ReminderIn, user=Depends(get_current_user)):
    doc = {"id": str(uuid.uuid4()), "user_id": user["id"], **body.model_dump(), "created_at": now_utc().isoformat()}
    await db.reminders.insert_one(dict(doc))
    return doc

@api.get("/reminders")
async def list_rem(user=Depends(get_current_user)):
    return await db.reminders.find({"user_id": user["id"]}, {"_id": 0}).sort("due_date", 1).to_list(500)

@api.put("/reminders/{rid}")
async def update_rem(rid: str, body: ReminderIn, user=Depends(get_current_user)):
    res = await db.reminders.update_one({"id": rid, "user_id": user["id"]}, {"$set": body.model_dump()})
    if res.matched_count == 0: raise HTTPException(404, "Not found")
    return await db.reminders.find_one({"id": rid}, {"_id": 0})

@api.delete("/reminders/{rid}")
async def delete_rem(rid: str, user=Depends(get_current_user)):
    await db.reminders.delete_one({"id": rid, "user_id": user["id"]})
    return {"ok": True}

# ---------- voice parse (Gemini 3 Flash) ----------
@api.post("/voice/parse")
async def voice_parse(body: VoiceParseIn, user=Depends(get_current_user)):
    text = body.text.strip()
    if not text:
        raise HTTPException(400, "Empty text")

    # fallback rule-based parser also runs to provide defaults
    fallback = rule_parse(text)

    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        sys_msg = (
            "You are a multilingual (Hindi/Hinglish/English) financial transaction parser. "
            "Given a short user phrase, output ONLY a strict JSON object with these exact keys: "
            "type (one of: expense, income, advance, transfer), "
            "amount (number), "
            "category (string from this list when possible: Petrol, Food, Tea, Travel, Shopping, EMI, Rent, Office, Staff, Misc, Advance, Client Payment, Salary, Refund, Cash Received), "
            "payment_mode (cash, upi, bank, card — default cash if unsure), "
            "person (string, empty if none), "
            "notes (string, original phrase). "
            "No markdown, no commentary. JSON ONLY."
        )
        chat = LlmChat(
            api_key=os.environ["EMERGENT_LLM_KEY"],
            session_id=f"voice-{user['id']}-{uuid.uuid4()}",
            system_message=sys_msg,
        ).with_model("gemini", "gemini-3-flash-preview")
        resp = await chat.send_message(UserMessage(text=text))
        raw = (resp or "").strip()
        # strip code fences if any
        raw = re.sub(r"^```(?:json)?", "", raw).strip()
        raw = re.sub(r"```$", "", raw).strip()
        data = json.loads(raw)
        # normalise
        out = {
            "type": str(data.get("type", fallback["type"])).lower(),
            "amount": float(data.get("amount", fallback["amount"]) or 0),
            "category": data.get("category") or fallback["category"],
            "payment_mode": str(data.get("payment_mode", fallback["payment_mode"])).lower(),
            "person": data.get("person") or fallback["person"],
            "notes": data.get("notes") or text,
        }
        if out["type"] not in ("expense","income","advance","transfer"):
            out["type"] = fallback["type"]
        if out["payment_mode"] not in ("cash","upi","bank","card"):
            out["payment_mode"] = "cash"
        return out
    except Exception as e:
        logger.warning(f"AI parse fallback: {e}")
        return fallback

def rule_parse(text: str) -> dict:
    t = text.lower()
    # amount
    m = re.search(r"(\d+(?:\.\d+)?)", t)
    amount = float(m.group(1)) if m else 0
    # type
    if any(k in t for k in ["mila", "received", "advance", "salary", "credit", "income"]):
        ttype = "advance" if "advance" in t else "income"
    else:
        ttype = "expense"
    # payment mode
    if "upi" in t: pm = "upi"
    elif "bank" in t or "transfer" in t: pm = "bank"
    elif "card" in t: pm = "card"
    else: pm = "cash"
    # category
    cats = {
        "petrol":"Petrol","fuel":"Petrol","gas":"Petrol",
        "food":"Food","khana":"Food","lunch":"Food","dinner":"Food",
        "tea":"Tea","chai":"Tea","coffee":"Tea",
        "travel":"Travel","uber":"Travel","ola":"Travel","cab":"Travel",
        "shopping":"Shopping","emi":"EMI","rent":"Rent","office":"Office","staff":"Staff",
        "salary":"Salary","advance":"Advance","client":"Client Payment","refund":"Refund",
    }
    cat = "Misc"
    for k, v in cats.items():
        if k in t:
            cat = v; break
    if ttype in ("income","advance") and cat == "Misc":
        cat = "Cash Received"
    # person — token before "se" or "from"
    person = ""
    m2 = re.search(r"([A-Za-z\u0900-\u097F]+)\s+(?:se|from)\b", text, re.IGNORECASE)
    if m2:
        person = m2.group(1).strip().title()
    return {"type": ttype, "amount": amount, "category": cat, "payment_mode": pm, "person": person, "notes": text}

# ---------- export ----------
@api.get("/export/excel")
async def export_excel(user=Depends(get_current_user), period: Optional[str] = None):
    rows = await _filtered_rows(user["id"], period)
    from openpyxl import Workbook
    wb = Workbook(); ws = wb.active; ws.title = "Transactions"
    headers = ["Date", "Type", "Category", "Amount", "Payment Mode", "Person", "Notes"]
    ws.append(headers)
    for r in rows:
        ws.append([r["date"][:10], r["type"], r["category"], r["amount"], r["payment_mode"], r.get("person",""), r.get("notes","")])
    buf = io.BytesIO(); wb.save(buf); buf.seek(0)
    fname = f"parshledger_{datetime.now().strftime('%Y%m%d')}.xlsx"
    return StreamingResponse(buf, media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", headers={"Content-Disposition": f'attachment; filename="{fname}"'})

@api.get("/export/pdf")
async def export_pdf(user=Depends(get_current_user), period: Optional[str] = None):
    rows = await _filtered_rows(user["id"], period)
    from reportlab.lib.pagesizes import A4
    from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
    from reportlab.lib.styles import getSampleStyleSheet
    from reportlab.lib import colors
    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, topMargin=30, bottomMargin=30)
    styles = getSampleStyleSheet()
    story = [Paragraph(f"<b>ParshLedger Report — {user['name']}</b>", styles["Title"]), Spacer(1, 12)]
    total_in = sum(r["amount"] for r in rows if r["type"] in ("income","advance"))
    total_out = sum(r["amount"] for r in rows if r["type"] == "expense")
    story.append(Paragraph(f"Total Income: ₹{total_in:.2f} &nbsp;&nbsp; Total Expense: ₹{total_out:.2f} &nbsp;&nbsp; Net: ₹{total_in-total_out:.2f}", styles["Normal"]))
    story.append(Spacer(1, 12))
    data = [["Date","Type","Category","Amount","Mode","Person"]]
    for r in rows:
        data.append([r["date"][:10], r["type"], r["category"], f"{r['amount']:.2f}", r["payment_mode"], r.get("person","")])
    tbl = Table(data, repeatRows=1, colWidths=[70,55,90,60,55,90])
    tbl.setStyle(TableStyle([
        ("BACKGROUND",(0,0),(-1,0),colors.HexColor("#0A0A0C")),
        ("TEXTCOLOR",(0,0),(-1,0),colors.HexColor("#D4AF37")),
        ("FONTNAME",(0,0),(-1,0),"Helvetica-Bold"),
        ("GRID",(0,0),(-1,-1),0.25,colors.grey),
        ("FONTSIZE",(0,0),(-1,-1),9),
        ("ROWBACKGROUNDS",(0,1),(-1,-1),[colors.whitesmoke, colors.white]),
    ]))
    story.append(tbl)
    doc.build(story); buf.seek(0)
    fname = f"parshledger_{datetime.now().strftime('%Y%m%d')}.pdf"
    return StreamingResponse(buf, media_type="application/pdf", headers={"Content-Disposition": f'attachment; filename="{fname}"'})

async def _filtered_rows(user_id: str, period: Optional[str]):
    q = {"user_id": user_id}
    if period:
        now = now_utc()
        if period == "today":
            start = now.replace(hour=0, minute=0, second=0, microsecond=0)
        elif period == "week":
            start = now - timedelta(days=7)
        elif period == "month":
            start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        else:
            start = None
        if start:
            q["date"] = {"$gte": start.isoformat()}
    return await db.transactions.find(q, {"_id": 0}).sort("date", -1).to_list(5000)

@api.get("/")
async def root():
    return {"app": "ParshLedger", "status": "ok"}

app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
