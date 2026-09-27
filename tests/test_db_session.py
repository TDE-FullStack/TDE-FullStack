import pytest
from app.models.usuario import Usuario
from werkzeug.security import generate_password_hash
from app import db


def test_db_session(app):
    """Teste: Verifica se o banco de dados está acessível e os usuários são criados."""
    with app.app_context():
        # Criar usuários admin e regular
        admin = Usuario(nome='admin', email='admin@example.com', tipo='admin')
        admin.set_password('admin123')
        db.session.add(admin)
        
        user = Usuario(nome='user', email='user@example.com', tipo='autor')
        user.set_password('user123')
        db.session.add(user)
        db.session.commit()
        
        # Verificar se os usuários foram criados
        created_admin = Usuario.query.filter_by(email='admin@example.com').first()
        created_user = Usuario.query.filter_by(email='user@example.com').first()
        
        assert created_admin is not None
        assert created_user is not None
        assert created_admin.tipo == 'admin'
        assert created_user.tipo == 'autor'