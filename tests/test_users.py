import pytest
from app import db
from app.models.usuario import Usuario
from tests.helpers import auth
from app.models.curso import Curso
from app.models.disciplina import Disciplina


def test_create_user_only_admin(client, admin_user, regular_user, admin_token, user_token):
    """Teste: Somente admin pode criar usuários."""
    data = {
        'nome': 'new_user',
        'email': 'new@example.com',
        'senha': 'newpass123',
        'tipo': 'autor'
    }

    # Sem token (deve falhar com 401)
    response = client.post('/api/users', json=data)
    assert response.status_code == 401

    # Com token de usuário comum (deve falhar)
    response = client.post('/api/users', json=data, headers=auth(user_token))
    assert response.status_code == 403

    # Com token de admin (deve passar)
    response = client.post('/api/users', json=data, headers=auth(admin_token))
    assert response.status_code == 201


def test_update_user_self(client, regular_user, user_token):
    """Teste: Usuário comum pode atualizar seus próprios dados."""
    update_data = {
        'nome': 'updated_user',
        'email': 'updated@example.com'
    }
    response = client.put(f'/api/users/{regular_user.id}', json=update_data, headers=auth(user_token))
    assert response.status_code == 200


def test_update_user_not_self(client, regular_user, user_token):
    """Teste: Usuário comum NÃO pode atualizar dados de outros usuários."""
    response = client.put(
        f'/api/users/{regular_user.id + 1}',
        json={'username': 'hacker'},
        headers=auth(user_token),
    )
    assert response.status_code == 403


def test_change_password_self(client, regular_user, user_token):
    """Teste: usuário altera a própria senha informando a senha atual correta."""
    response = client.put(
        f'/api/users/{regular_user.id}/change-password',
        json={'senha_atual': 'user123', 'nova_senha': 'novaSenha123'},
        headers=auth(user_token),
    )
    assert response.status_code == 200

    response = client.post('/api/login', json={'email': 'user@example.com', 'senha': 'novaSenha123'})
    assert response.status_code == 200


def test_change_password_wrong_current(client, regular_user, user_token):
    """Teste: senha atual incorreta retorna 400."""
    response = client.put(
        f'/api/users/{regular_user.id}/change-password',
        json={'senha_atual': 'errada', 'nova_senha': 'novaSenha123'},
        headers=auth(user_token),
    )
    assert response.status_code == 400
    assert 'error' in response.get_json()


def test_change_password_missing_fields(client, regular_user, user_token):
    """Teste: campos ausentes retornam 400."""
    response = client.put(
        f'/api/users/{regular_user.id}/change-password',
        json={'senha_atual': 'user123'},
        headers=auth(user_token),
    )
    assert response.status_code == 400


def test_change_password_not_self(client, regular_user, user_token):
    """Teste: usuário comum NÃO pode alterar senha de outro usuário."""
    response = client.put(
        f'/api/users/{regular_user.id + 1}/change-password',
        json={'senha_atual': 'user123', 'nova_senha': 'novaSenha123'},
        headers=auth(user_token),
    )
    assert response.status_code == 403


def test_change_password_same_as_current(client, regular_user, user_token):
    """Teste: nova senha igual à senha atual é rejeitada com 400."""
    response = client.put(
        f'/api/users/{regular_user.id}/change-password',
        json={'senha_atual': 'user123', 'nova_senha': 'user123'},
        headers=auth(user_token),
    )
    assert response.status_code == 400
    assert 'error' in response.get_json()


def test_delete_user_only_admin(client, admin_user, regular_user, admin_token, user_token):
    """Teste: Somente admin pode deletar usuários."""
    response = client.delete(f'/api/users/{regular_user.id}', headers=auth(user_token))
    assert response.status_code == 403

    response = client.delete(f'/api/users/{regular_user.id}', headers=auth(admin_token))
    assert response.status_code == 204


def test_reset_password_only_admin(client, admin_user, regular_user, admin_token, user_token):
    """Teste: Somente admin pode resetar senha de outros usuários."""
    response = client.post(
        f'/api/users/{regular_user.id}/reset-password',
        json={'nova_senha': 'newpass123'},
        headers=auth(user_token),
    )
    assert response.status_code == 403

    response = client.post(
        f'/api/users/{regular_user.id}/reset-password',
        json={'nova_senha': 'newpass123'},
        headers=auth(admin_token),
    )
    assert response.status_code == 200


def test_list_users_pagination(client, admin_user, admin_token):
    """Teste: Listagem de usuários com paginação funciona corretamente."""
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

    response = client.get('/api/users')
    assert response.status_code == 401

    response = client.get('/api/users?page=1&size=3', headers=auth(admin_token))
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

    response = client.get('/api/users?page=2&size=3', headers=auth(admin_token))
    assert response.status_code == 200
    data = response.get_json()
    assert isinstance(data['items'], list)
    assert data['page'] == 2


def test_create_user_duplicate_email(client, admin_user, regular_user, admin_token):
    """Teste: criação com email já existente retorna 400."""
    data = {
        'nome': 'dup',
        'email': 'user@example.com',
        'senha': 'pass123',
        'tipo': 'autor'
    }
    response = client.post('/api/users', json=data, headers=auth(admin_token))
    assert response.status_code == 400
    assert 'error' in response.get_json()

    data['email'] = '  USER@Example.com  '
    response = client.post('/api/users', json=data, headers=auth(admin_token))
    assert response.status_code == 400
    assert 'error' in response.get_json()


def test_create_user_invalid_tipo(client, admin_user, admin_token):
    """Teste: tipo deve aceitar apenas 'admin' ou 'autor'."""
    data = {'nome': 'x', 'email': 'x@example.com', 'senha': 'pass123', 'tipo': 'user'}
    response = client.post('/api/users', json=data, headers=auth(admin_token))
    assert response.status_code == 400


def test_create_user_invalid_email(client, admin_user, admin_token):
    """Teste: email sem '@' é rejeitado."""
    data = {'nome': 'x', 'email': 'sem-arroba', 'senha': 'pass123', 'tipo': 'autor'}
    response = client.post('/api/users', json=data, headers=auth(admin_token))
    assert response.status_code == 400


def test_reset_password_bad_payload(client, admin_user, regular_user, admin_token):
    """Teste: reset de senha sem body ou com senha vazia retorna 400."""
    response = client.post(
        f'/api/users/{regular_user.id}/reset-password',
        headers=auth(admin_token),
    )
    assert response.status_code == 400

    response = client.post(
        f'/api/users/{regular_user.id}/reset-password',
        json={'nova_senha': ''},
        headers=auth(admin_token),
    )
    assert response.status_code == 400


def test_reset_password_rejects_new_password_alias(client, admin_user, regular_user, admin_token):
    """Teste: apenas `nova_senha` é aceito; o alias `new_password` foi removido."""
    response = client.post(
        f'/api/users/{regular_user.id}/reset-password',
        json={'new_password': 'newpass123'},
        headers=auth(admin_token),
    )
    assert response.status_code == 400
    assert 'error' in response.get_json()


def test_reset_password_user_not_found(client, admin_user, admin_token):
    """Teste: reset de senha para usuário inexistente retorna 404."""
    response = client.post(
        '/api/users/999999/reset-password',
        json={'nova_senha': 'newpass123'},
        headers=auth(admin_token),
    )
    assert response.status_code == 404


def test_update_profile_duplicate_email(client, admin_user, regular_user, user_token):
    """Teste: edição de perfil não permite email já existente (IntegrityError -> 400)."""
    response = client.put(
        f'/api/users/{regular_user.id}',
        json={'email': 'admin@example.com'},
        headers=auth(user_token),
    )
    assert response.status_code == 400
    assert 'error' in response.get_json()


def test_pagination_attack_and_invalid_types(client, admin_user, admin_token):
    """Teste: size > 100 é limitado e tipos inválidos caem no default."""
    headers = auth(admin_token)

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

def test_link_and_unlink_course_and_discipline(client, admin_token, regular_user):
    with client.application.app_context():
        curso = Curso(nome="Curso Relacionamento", formato_aula="presencial")
        db.session.add(curso)
        db.session.commit()
        c_id = curso.id

        disc = Disciplina(nome="Disc Relacionamento", carga_horaria=60, turno="Noturno", curso_id=c_id)
        db.session.add(disc)
        db.session.commit()
        d_id = disc.id

    res = client.post(f'/api/users/{regular_user.id}/courses/{c_id}', headers=auth(admin_token))
    assert res.status_code == 200
    
    res = client.post(f'/api/users/{regular_user.id}/disciplines/{d_id}', headers=auth(admin_token))
    assert res.status_code == 200
    
    res = client.get(f'/api/users/{regular_user.id}', headers=auth(admin_token))
    assert res.status_code == 200
    data = res.get_json()
    assert len(data['cursos']) == 1
    assert len(data['disciplinas']) == 1
    
    res = client.delete(f'/api/users/{regular_user.id}/disciplines/{d_id}', headers=auth(admin_token))
    assert res.status_code == 204

    res = client.delete(f'/api/users/{regular_user.id}/courses/{c_id}', headers=auth(admin_token))
    assert res.status_code == 204


def test_admin_cannot_delete_or_reset_self(client, admin_user, admin_token):
    """Teste: Admin não pode remover nem resetar a própria senha via rotas administrativas."""
    res_delete = client.delete(f'/api/users/{admin_user.id}', headers=auth(admin_token))
    assert res_delete.status_code == 400
    assert 'error' in res_delete.get_json()

    res_reset = client.post(
        f'/api/users/{admin_user.id}/reset-password',
        json={'nova_senha': 'mudar123'},
        headers=auth(admin_token),
    )
    assert res_reset.status_code == 400
    assert 'error' in res_reset.get_json()