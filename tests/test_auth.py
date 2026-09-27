import pytest
from app.models.usuario import Usuario
from app import db

def test_login_success(client):
    user = Usuario(email='test@example.com', nome='testuser', tipo='user')
    user.set_password('password')
    db.session.add(user)
    db.session.commit()

    response = client.post('/api/login', json={'email': 'test@example.com', 'senha': 'password'})
    assert response.status_code == 200
    assert 'access_token' in response.get_json()

def test_protected_route_without_jwt(client):
    response = client.get('/api/users')
    assert response.status_code == 401
