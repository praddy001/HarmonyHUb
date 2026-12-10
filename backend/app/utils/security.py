import hashlib
import hmac
import secrets
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from flask import current_app

_ph = PasswordHasher(time_cost=2, memory_cost=65536, parallelism=2)


def hash_password(password: str) -> str:
    return _ph.hash(password)


def verify_password(password_hash: str, password: str) -> bool:
    try:
        return _ph.verify(password_hash, password)
    except (VerifyMismatchError, Exception):
        return False


def generate_otp() -> str:
    return f"{secrets.randbelow(1_000_000):06d}"


def hash_otp(otp: str, email: str, purpose: str) -> str:
    secret = current_app.config["SECRET_KEY"].encode("utf-8")
    payload = f"{email.strip().lower()}:{purpose}:{otp}".encode("utf-8")
    return hmac.new(secret, payload, hashlib.sha256).hexdigest()


def verify_otp_hash(otp: str, email: str, purpose: str, stored_hash: str) -> bool:
    expected = hash_otp(otp, email, purpose)
    return hmac.compare_digest(expected, stored_hash)


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()
