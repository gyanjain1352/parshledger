"""ParshLedger backend tests - auth, transactions, dashboard, advances, reminders, voice, export."""
import os, io, time, uuid, pytest, requests
from dotenv import load_dotenv
load_dotenv("/app/frontend/.env")

BASE_URL = os.environ['REACT_APP_BACKEND_URL'].rstrip('/') + "/api"
DEMO_EMAIL = "demo@parshledger.app"
DEMO_PASS = "demo12345"

session = requests.Session()
session.headers.update({"Content-Type": "application/json"})

# ---------- auth ----------
def _login_or_register(email, password, name="Demo Founder"):
    r = session.post(f"{BASE_URL}/auth/login", json={"email": email, "password": password})
    if r.status_code == 200:
        return r.json()["token"], r.json()["user"]
    r = session.post(f"{BASE_URL}/auth/register", json={"name": name, "email": email, "password": password})
    assert r.status_code == 200, f"register failed {r.status_code} {r.text}"
    return r.json()["token"], r.json()["user"]

@pytest.fixture(scope="module")
def auth():
    t, u = _login_or_register(DEMO_EMAIL, DEMO_PASS)
    return {"token": t, "user": u, "headers": {"Authorization": f"Bearer {t}", "Content-Type":"application/json"}}

@pytest.fixture(scope="module")
def auth_b():
    email = f"testb_{uuid.uuid4().hex[:6]}@parshledger.app"
    t, u = _login_or_register(email, "test12345", name="User B")
    return {"token": t, "user": u, "headers": {"Authorization": f"Bearer {t}", "Content-Type":"application/json"}}

def test_root():
    r = requests.get(f"{BASE_URL}/")
    assert r.status_code == 200
    assert r.json().get("status") == "ok"

def test_register_duplicate():
    r = session.post(f"{BASE_URL}/auth/register", json={"name":"x","email":DEMO_EMAIL,"password":DEMO_PASS})
    assert r.status_code == 400

def test_login_invalid():
    r = session.post(f"{BASE_URL}/auth/login", json={"email":DEMO_EMAIL,"password":"wrong"})
    assert r.status_code == 401

def test_login_valid(auth):
    assert auth["token"] and auth["user"]["email"] == DEMO_EMAIL

def test_me_no_token():
    r = requests.get(f"{BASE_URL}/auth/me")
    assert r.status_code == 401

def test_me_valid(auth):
    r = requests.get(f"{BASE_URL}/auth/me", headers=auth["headers"])
    assert r.status_code == 200
    d = r.json()
    assert d["email"] == DEMO_EMAIL
    assert "password" not in d and "_id" not in d

# ---------- transactions ----------
@pytest.fixture(scope="module")
def created_txns(auth):
    ids = []
    payloads = [
        {"type":"expense","amount":500,"category":"Petrol","payment_mode":"cash","notes":"TEST petrol"},
        {"type":"income","amount":50000,"category":"Salary","payment_mode":"bank","notes":"TEST salary"},
        {"type":"advance","amount":10000,"category":"Advance","payment_mode":"upi","person":"Rahul","notes":"TEST adv"},
        {"type":"transfer","amount":2000,"category":"Misc","payment_mode":"card","notes":"TEST transfer"},
    ]
    for p in payloads:
        r = requests.post(f"{BASE_URL}/transactions", json=p, headers=auth["headers"])
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["amount"] == p["amount"] and d["type"] == p["type"]
        ids.append(d["id"])
    yield ids
    for i in ids:
        requests.delete(f"{BASE_URL}/transactions/{i}", headers=auth["headers"])

def test_txn_list_all(auth, created_txns):
    r = requests.get(f"{BASE_URL}/transactions", headers=auth["headers"])
    assert r.status_code == 200
    rows = r.json()
    assert len([x for x in rows if x["id"] in created_txns]) == 4

def test_txn_filter_type(auth, created_txns):
    r = requests.get(f"{BASE_URL}/transactions?type=expense", headers=auth["headers"])
    assert r.status_code == 200
    assert all(x["type"] == "expense" for x in r.json())

def test_txn_filter_period(auth, created_txns):
    for p in ["today","week","month"]:
        r = requests.get(f"{BASE_URL}/transactions?period={p}", headers=auth["headers"])
        assert r.status_code == 200

def test_txn_filter_payment_mode(auth, created_txns):
    r = requests.get(f"{BASE_URL}/transactions?payment_mode=cash", headers=auth["headers"])
    assert r.status_code == 200
    assert all(x["payment_mode"] == "cash" for x in r.json())

def test_txn_filter_person(auth, created_txns):
    r = requests.get(f"{BASE_URL}/transactions?person=rahul", headers=auth["headers"])
    assert r.status_code == 200
    assert any("Rahul" in (x.get("person") or "") for x in r.json())

def test_txn_update(auth, created_txns):
    tid = created_txns[0]
    payload = {"type":"expense","amount":777,"category":"Food","payment_mode":"upi","notes":"TEST upd"}
    r = requests.put(f"{BASE_URL}/transactions/{tid}", json=payload, headers=auth["headers"])
    assert r.status_code == 200
    assert r.json()["amount"] == 777
    g = requests.get(f"{BASE_URL}/transactions", headers=auth["headers"]).json()
    assert any(x["id"] == tid and x["amount"] == 777 for x in g)

def test_txn_delete_persistence(auth):
    p = {"type":"expense","amount":1,"category":"Misc","payment_mode":"cash","notes":"TEST del"}
    r = requests.post(f"{BASE_URL}/transactions", json=p, headers=auth["headers"])
    tid = r.json()["id"]
    r2 = requests.delete(f"{BASE_URL}/transactions/{tid}", headers=auth["headers"])
    assert r2.status_code == 200
    rows = requests.get(f"{BASE_URL}/transactions", headers=auth["headers"]).json()
    assert not any(x["id"] == tid for x in rows)

def test_txn_isolation(auth, auth_b, created_txns):
    tid = created_txns[1]
    rows_b = requests.get(f"{BASE_URL}/transactions", headers=auth_b["headers"]).json()
    assert not any(x["id"] == tid for x in rows_b)
    r = requests.delete(f"{BASE_URL}/transactions/{tid}", headers=auth_b["headers"])
    assert r.status_code == 404
    r = requests.put(f"{BASE_URL}/transactions/{tid}",
                     json={"type":"expense","amount":1,"category":"x","payment_mode":"cash"},
                     headers=auth_b["headers"])
    assert r.status_code == 404

# ---------- dashboard ----------
def test_dashboard(auth, created_txns):
    r = requests.get(f"{BASE_URL}/dashboard/summary", headers=auth["headers"])
    assert r.status_code == 200
    d = r.json()
    for k in ["today_spent","today_received","month_expense","month_income","total_balance",
              "balances","pending_receivables","weekly_expense","category_breakdown","monthly_compare"]:
        assert k in d, f"missing {k}"
    assert set(d["balances"].keys()) >= {"cash","upi","bank","card"}
    assert len(d["weekly_expense"]) == 7
    assert len(d["monthly_compare"]) == 6

# ---------- advances ----------
def test_advances_crud(auth):
    p = {"client_name":"TEST Client","project_name":"P1","total_amount":10000,
         "advance_received":3000,"status":"partial","notes":"TEST"}
    r = requests.post(f"{BASE_URL}/advances", json=p, headers=auth["headers"])
    assert r.status_code == 200
    aid = r.json()["id"]
    r2 = requests.get(f"{BASE_URL}/advances", headers=auth["headers"])
    assert any(x["id"] == aid for x in r2.json())
    p["advance_received"] = 10000; p["status"] = "cleared"
    r3 = requests.put(f"{BASE_URL}/advances/{aid}", json=p, headers=auth["headers"])
    assert r3.status_code == 200 and r3.json()["status"] == "cleared"
    r4 = requests.delete(f"{BASE_URL}/advances/{aid}", headers=auth["headers"])
    assert r4.status_code == 200

# ---------- reminders ----------
def test_reminders_crud(auth):
    p = {"title":"TEST EMI","amount":2500,"due_date":"2026-02-15T00:00:00",
         "type":"emi","notes":"TEST","done":False}
    r = requests.post(f"{BASE_URL}/reminders", json=p, headers=auth["headers"])
    assert r.status_code == 200
    rid = r.json()["id"]
    p["done"] = True
    r3 = requests.put(f"{BASE_URL}/reminders/{rid}", json=p, headers=auth["headers"])
    assert r3.status_code == 200 and r3.json()["done"] is True
    r4 = requests.delete(f"{BASE_URL}/reminders/{rid}", headers=auth["headers"])
    assert r4.status_code == 200

# ---------- voice parse ----------
@pytest.mark.parametrize("phrase", [
    "आज 500 पेट्रोल",
    "Rahul se 10000 advance mila",
    "250 chai cash",
    "300 khana upi",
    "Salary 50000 mila",
])
def test_voice_parse(auth, phrase):
    r = requests.post(f"{BASE_URL}/voice/parse", json={"text": phrase}, headers=auth["headers"], timeout=60)
    assert r.status_code == 200, r.text
    d = r.json()
    for k in ["type","amount","category","payment_mode","person","notes"]:
        assert k in d
    assert d["type"] in ("expense","income","advance","transfer")
    assert d["payment_mode"] in ("cash","upi","bank","card")
    assert isinstance(d["amount"], (int, float))

def test_voice_parse_empty(auth):
    r = requests.post(f"{BASE_URL}/voice/parse", json={"text": ""}, headers=auth["headers"])
    assert r.status_code == 400

# ---------- export ----------
def test_export_excel(auth):
    r = requests.get(f"{BASE_URL}/export/excel?period=month", headers=auth["headers"])
    assert r.status_code == 200
    assert "spreadsheetml" in r.headers.get("content-type","")
    assert len(r.content) > 100

def test_export_pdf(auth):
    r = requests.get(f"{BASE_URL}/export/pdf?period=month", headers=auth["headers"])
    assert r.status_code == 200
    assert r.headers.get("content-type","").startswith("application/pdf")
    assert r.content[:4] == b"%PDF"
