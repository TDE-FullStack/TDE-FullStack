import pytest
from app.models.usuario import Usuario
from app import db

def test_login_success(client):
    user = Usuario(email='test@example.com', nome='testuser', tipo='autor')
    user.set_password('password')
    db.session.add(user)
    db.session.commit()

    response = client.post('/api/login', json={'email': 'test@example.com', 'senha': 'password'})
    assert response.status_code == 200
    assert 'access_token' in response.get_json()


def test_login_normalizes_email_case_and_whitespace(client):
    user = Usuario(email='case@example.com', nome='Case User', tipo='autor')
    user.set_password('password')
    db.session.add(user)
    db.session.commit()

    response = client.post('/api/login', json={'email': '  Case@Example.COM  ', 'senha': 'password'})
    assert response.status_code == 200
    assert 'access_token' in response.get_json()

def test_protected_route_without_jwt(client):
    response = client.get('/api/users')
    assert response.status_code == 401


def test_login_missing_body(client):
    response = client.post('/api/login')
    assert response.status_code == 400


def test_login_missing_fields(client):
    response = client.post('/api/login', json={'email': 'test@example.com'})
    assert response.status_code == 400


def test_login_wrong_credentials(client):
    response = client.post('/api/login', json={'email': 'nobody@example.com', 'senha': 'wrong'})
    assert response.status_code == 401
    assert 'error' in response.get_json()


def test_login_invalid_types(client):
    response = client.post('/api/login', json={'email': 123, 'senha': []})
    assert response.status_code == 400
    assert 'error' in response.get_json()

    response = client.post('/api/login', json={'email': {'a': 1}, 'senha': 'x'})
    assert response.status_code == 400

    response = client.post('/api/login', json={'email': '   ', 'senha': '   '})
    assert response.status_code == 400
