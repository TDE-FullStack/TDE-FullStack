import pytest
from app.models.usuario import Usuario
from app import db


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
            user = Usuario(nome='user', email='user@example.com', tipo='autor')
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
        'tipo': 'autor'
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
    assert response.status_code == 403


def test_change_password_self(client, regular_user):
    """Teste: usuário altera a própria senha informando a senha atual correta."""
    user_token = get_user_token(client)
    response = client.put(
        f'/api/users/{regular_user.id}/change-password',
        json={'senha_atual': 'user123', 'nova_senha': 'novaSenha123'},
        headers={'Authorization': f'Bearer {user_token}'}
    )
    assert response.status_code == 200

    # Login com a nova senha deve funcionar
    response = client.post('/api/login', json={'email': 'user@example.com', 'senha': 'novaSenha123'})
    assert response.status_code == 200


def test_change_password_wrong_current(client, regular_user):
    """Teste: senha atual incorreta retorna 400."""
    user_token = get_user_token(client)
    response = client.put(
        f'/api/users/{regular_user.id}/change-password',
        json={'senha_atual': 'errada', 'nova_senha': 'novaSenha123'},
        headers={'Authorization': f'Bearer {user_token}'}
    )
    assert response.status_code == 400
    assert 'error' in response.get_json()


def test_change_password_missing_fields(client, regular_user):
    """Teste: campos ausentes retornam 400."""
    user_token = get_user_token(client)
    response = client.put(
        f'/api/users/{regular_user.id}/change-password',
        json={'senha_atual': 'user123'},
        headers={'Authorization': f'Bearer {user_token}'}
    )
    assert response.status_code == 400


def test_change_password_not_self(client, regular_user):
    """Teste: usuário comum NÃO pode alterar senha de outro usuário."""
    user_token = get_user_token(client)
    response = client.put(
        f'/api/users/{regular_user.id + 1}/change-password',
        json={'senha_atual': 'user123', 'nova_senha': 'novaSenha123'},
        headers={'Authorization': f'Bearer {user_token}'}
    )
    assert response.status_code == 403


def test_change_password_same_as_current(client, regular_user):
    """Teste: nova senha igual à senha atual é rejeitada com 400."""
    user_token = get_user_token(client)
    response = client.put(
        f'/api/users/{regular_user.id}/change-password',
        json={'senha_atual': 'user123', 'nova_senha': 'user123'},
        headers={'Authorization': f'Bearer {user_token}'}
    )
    assert response.status_code == 400
    assert 'error' in response.get_json()


def test_delete_user_only_admin(client, admin_user, regular_user):
    """Teste: Somente admin pode deletar usuários."""
    admin_token = get_admin_token(client)
    user_token = get_user_token(client)
    
    # Teste deleção com token de usuário comum (deve falhar)
    response = client.delete(f'/api/users/{regular_user.id}', headers={'Authorization': f'Bearer {user_token}'})
    assert response.status_code == 403
    
    # Teste deleção com token de admin (deve passar)
    response = client.delete(f'/api/users/{regular_user.id}', headers={'Authorization': f'Bearer {admin_token}'})
    assert response.status_code == 204


def test_reset_password_only_admin(client, admin_user, regular_user):
    """Teste: Somente admin pode resetar senha de outros usuários."""
    admin_token = get_admin_token(client)
    user_token = get_user_token(client)
    
    # Teste reset de senha com token de usuário comum (deve falhar)
    response = client.post(f'/api/users/{regular_user.id}/reset-password', json={'nova_senha': 'newpass123'}, headers={'Authorization': f'Bearer {user_token}'})
    assert response.status_code == 403
    
    # Teste reset de senha com token de admin (deve passar)
    response = client.post(f'/api/users/{regular_user.id}/reset-password', json={'nova_senha': 'newpass123'}, headers={'Authorization': f'Bearer {admin_token}'})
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
                tipo='autor'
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


def test_create_user_duplicate_email(client, admin_user, regular_user):
    """Teste: criação com email já existente retorna 400."""
    admin_token = get_admin_token(client)
    data = {
        'nome': 'dup',
        'email': 'user@example.com',
        'senha': 'pass123',
        'tipo': 'autor'
    }
    response = client.post('/api/users', json=data, headers={'Authorization': f'Bearer {admin_token}'})
    assert response.status_code == 400
    assert 'error' in response.get_json()


def test_create_user_invalid_tipo(client, admin_user):
    """Teste: tipo deve aceitar apenas 'admin' ou 'autor'."""
    admin_token = get_admin_token(client)
    data = {'nome': 'x', 'email': 'x@example.com', 'senha': 'pass123', 'tipo': 'user'}
    response = client.post('/api/users', json=data, headers={'Authorization': f'Bearer {admin_token}'})
    assert response.status_code == 400


def test_create_user_invalid_email(client, admin_user):
    """Teste: email sem '@' é rejeitado."""
    admin_token = get_admin_token(client)
    data = {'nome': 'x', 'email': 'sem-arroba', 'senha': 'pass123', 'tipo': 'autor'}
    response = client.post('/api/users', json=data, headers={'Authorization': f'Bearer {admin_token}'})
    assert response.status_code == 400


def test_reset_password_bad_payload(client, admin_user, regular_user):
    """Teste: reset de senha sem body ou com senha vazia retorna 400."""
    admin_token = get_admin_token(client)

    response = client.post(
        f'/api/users/{regular_user.id}/reset-password',
        headers={'Authorization': f'Bearer {admin_token}'}
    )
    assert response.status_code == 400

    response = client.post(
        f'/api/users/{regular_user.id}/reset-password',
        json={'nova_senha': ''},
        headers={'Authorization': f'Bearer {admin_token}'}
    )
    assert response.status_code == 400


def test_reset_password_user_not_found(client, admin_user):
    """Teste: reset de senha para usuário inexistente retorna 404."""
    admin_token = get_admin_token(client)
    response = client.post(
        '/api/users/999999/reset-password',
        json={'nova_senha': 'newpass123'},
        headers={'Authorization': f'Bearer {admin_token}'}
    )
    assert response.status_code == 404


def test_update_profile_duplicate_email(client, admin_user, regular_user):
    """Teste: edição de perfil não permite email já existente (IntegrityError -> 400)."""
    user_token = get_user_token(client)
    response = client.put(
        f'/api/users/{regular_user.id}',
        json={'email': 'admin@example.com'},
        headers={'Authorization': f'Bearer {user_token}'}
    )
    assert response.status_code == 400
    assert 'error' in response.get_json()


def test_pagination_attack_and_invalid_types(client, admin_user):
    """Teste: size > 100 é limitado e tipos inválidos caem no default."""
    admin_token = get_admin_token(client)
    headers = {'Authorization': f'Bearer {admin_token}'}

    response = client.get('/api/users?page=1&size=1000', headers=headers)
    assert response.status_code == 200
    assert response.get_json()['size'] == 100

    response = client.get('/api/users?page=abc&size=xyz', headers=headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data['page'] == 1
    assert data['size'] == 10

    response = client.get('/api/users?page=-5&size=-10', headers=headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data['page'] == 1
    assert data['size'] == 10