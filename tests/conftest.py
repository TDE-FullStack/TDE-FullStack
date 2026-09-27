import pytest
from app import create_app, db
from app.models.usuario import Usuario

@pytest.fixture
def app():
    app = create_app({
        'TESTING': True,
        'SQLALCHEMY_DATABASE_URI': 'sqlite:///:memory:',
        'JWT_SECRET_KEY': 'test-secret-key-with-more-than-32-characters'
    })

    with app.app_context():
        db.create_all()
        yield app
        db.drop_all()

@pytest.fixture
def client(app):
    return app.test_client()

@pytest.fixture
def admin_user(app):
    admin = Usuario(nome='admin', email='admin@example.com', tipo='admin')
    admin.set_password('admin123')
    db.session.add(admin)
    db.session.commit()
    return admin

@pytest.fixture
def regular_user(app):
    user = Usuario(nome='user', email='user@example.com', tipo='autor')
    user.set_password('user123')
    db.session.add(user)
    db.session.commit()
    return user

@pytest.fixture
def admin_token(client, admin_user):
    response = client.post('/api/login', json={'email': admin_user.email, 'senha': 'admin123'})
    assert response.status_code == 200
    return response.json['access_token']

@pytest.fixture
def user_token(client, regular_user):
    response = client.post('/api/login', json={'email': regular_user.email, 'senha': 'user123'})
    assert response.status_code == 200
    return response.json['access_token']