import pytest
from app.models.usuario import Usuario
from werkzeug.security import generate_password_hash
from app import db
from app.services.user_service import UserService
from app.routes.auth_routes import login


def get_admin_token(client):
    """Retorna um token JWT válido para o admin."""
    response = client.post('/api/login', json={
        'email': 'admin@example.com',
        'senha': 'admin123'
    })
    assert response.status_code == 200
    return response.json['access_token']


def get_user_token(client):
    """Retorna um token JWT válido para um usuário comum."""
    response = client.post('/api/login', json={
        'email': 'user@example.com',
        'senha': 'user123'
    })
    assert response.status_code == 200
    return response.json['access_token']


@pytest.fixture
def admin_user(app):
    with app.app_context():
        admin = Usuario.query.filter_by(email='admin@example.com').first()
        if not admin:
            admin = Usuario(nome='admin', email='admin@example.com', tipo='admin')
            admin.set_password('admin123')
            db.session.add(admin)
            db.session.commit()
        return admin


@pytest.fixture
def regular_user(app):
    with app.app_context():
        user = Usuario.query.filter_by(email='user@example.com').first()
        if not user:
            user = Usuario(nome='user', email='user@example.com', tipo='user')
            user.set_password('user123')
            db.session.add(user)
            db.session.commit()
        db.session.refresh(user)
        return user


def test_create_user_only_admin(client, admin_user, regular_user):
    """Teste: Somente admin pode criar usuários."""
    data = {
        'nome': 'new_user',
        'email': 'new@example.com',
        'senha': 'newpass123',
        'tipo': 'user'
    }
    
    # Teste com token inválido (deve falhar com 401)
    response = client.post('/api/users', json=data)
    assert response.status_code == 401
    
    # Teste com token de usuário comum (deve falhar)
    user_token = get_user_token(client)
    response = client.post('/api/users', json=data, headers={'Authorization': f'Bearer {user_token}'})
    assert response.status_code == 403
    
    # Teste com token de admin (deve passar)
    admin_token = get_admin_token(client)
    response = client.post('/api/users', json=data, headers={'Authorization': f'Bearer {admin_token}'})
    assert response.status_code == 201


def test_update_user_self(client, regular_user):
    """Teste: Usuário comum pode atualizar seus próprios dados."""
    user_token = get_user_token(client)
    
    # Dados para atualização
    update_data = {
        'nome': 'updated_user',
        'email': 'updated@example.com'
    }
    
    # Teste atualização com token de usuário comum (deve passar)
    response = client.put(f'/api/users/{regular_user.id}', json=update_data, headers={'Authorization': f'Bearer {user_token}'})
    assert response.status_code == 200


def test_update_user_not_self(client, regular_user):
    """Teste: Usuário comum NÃO pode atualizar dados de outros usuários."""
    user_token = get_user_token(client)
    
    # Teste atualização de outro usuário (deve falhar)
    response = client.put(f'/api/users/{regular_user.id + 1}', json={'username': 'hacker'}, headers={'Authorization': f'Bearer {user_token}'})
    assert response.status_code == 404 or response.status_code == 403


def test_delete_user_only_admin(client, admin_user, regular_user):
    """Teste: Somente admin pode deletar usuários."""
    admin_token = get_admin_token(client)
    user_token = get_user_token(client)
    
    # Teste deleção com token de usuário comum (deve falhar)
    response = client.delete(f'/api/users/{regular_user.id}', headers={'Authorization': f'Bearer {user_token}'})
    assert response.status_code == 403
    
    # Teste deleção com token de admin (deve passar)
    response = client.delete(f'/api/users/{regular_user.id}', headers={'Authorization': f'Bearer {admin_token}'})
    assert response.status_code == 200


def test_reset_password_only_admin(client, admin_user, regular_user):
    """Teste: Somente admin pode resetar senha de outros usuários."""
    admin_token = get_admin_token(client)
    user_token = get_user_token(client)
    
    # Teste reset de senha com token de usuário comum (deve falhar)
    response = client.post(f'/api/users/{regular_user.id}/reset-password', json={'new_password': 'newpass123'}, headers={'Authorization': f'Bearer {user_token}'})
    assert response.status_code == 403
    
    # Teste reset de senha com token de admin (deve passar)
    response = client.post(f'/api/users/{regular_user.id}/reset-password', json={'new_password': 'newpass123'}, headers={'Authorization': f'Bearer {admin_token}'})
    assert response.status_code == 200


def test_list_users_pagination(client, admin_user):
    """Teste: Listagem de usuários com paginação funciona corretamente."""
    admin_token = get_admin_token(client)
    
    # Criar alguns usuários adicionais
    with client.application.app_context():
        for i in range(5):
            user = Usuario(
                nome=f'User {i}',
                email=f'user{i}@example.com',
                tipo='user'
            )
            user.set_password('pass123')
            db.session.add(user)
        db.session.commit()
    
    # Teste sem token (deve falhar com 401)
    response = client.get('/api/users')
    assert response.status_code == 401
    
    # Teste com token de admin e paginação
    response = client.get('/api/users?page=1&size=3', headers={'Authorization': f'Bearer {admin_token}'})
    assert response.status_code == 200
    data = response.get_json()
    assert isinstance(data, dict)
    assert set(data) >= {'items', 'total', 'page', 'size', 'pages'}
    assert isinstance(data['items'], list)
    assert len(data['items']) <= 3
    assert data['page'] == 1
    assert data['size'] == 3
    assert data['total'] >= 5
    assert data['pages'] >= 2

    # Teste página 2
    response = client.get('/api/users?page=2&size=3', headers={'Authorization': f'Bearer {admin_token}'})
    assert response.status_code == 200
    data = response.get_json()
    assert isinstance(data['items'], list)
    assert data['page'] == 2