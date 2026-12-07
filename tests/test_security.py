from tests.helpers import auth


def test_deleted_user_jwt_returns_401_instead_of_500(client, admin_token, regular_user, user_token):
    delete_res = client.delete(f'/api/users/{regular_user.id}', headers=auth(admin_token))
    assert delete_res.status_code == 204

    response = client.get('/api/evaluations', headers=auth(user_token))
    assert response.status_code == 401
    assert 'error' in response.get_json()

    admin_route_response = client.get('/api/users', headers=auth(user_token))
    assert admin_route_response.status_code == 401


def test_cors_allows_configured_origin_and_blocks_unknown(client):
    allowed = client.get('/api/courses', headers={'Origin': 'http://localhost:4200'})
    assert allowed.headers.get('Access-Control-Allow-Origin') == 'http://localhost:4200'

    blocked = client.get('/api/courses', headers={'Origin': 'https://evil.example.com'})
    assert blocked.headers.get('Access-Control-Allow-Origin') is None


def test_root_endpoint_requires_jwt(client, user_token):
    unauth = client.get('/')
    assert unauth.status_code == 401

    auth_res = client.get('/', headers=auth(user_token))
    assert auth_res.status_code == 200
    assert auth_res.get_json()['status'] == 'online'
