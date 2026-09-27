from app import db

# Association tables for many-to-many relationships (matching script_banco_tde1.sql)
usuario_curso = db.Table(
    'usuario_curso',
    db.Column('usuario_id', db.Integer, db.ForeignKey('usuarios.id'), primary_key=True),
    db.Column('curso_id', db.Integer, db.ForeignKey('cursos.id'), primary_key=True)
)

usuario_disciplina = db.Table(
    'usuario_disciplina',
    db.Column('usuario_id', db.Integer, db.ForeignKey('usuarios.id'), primary_key=True),
    db.Column('disciplina_id', db.Integer, db.ForeignKey('disciplinas.id'), primary_key=True)
)

# Aliases for compatibility
user_courses = usuario_curso
user_disciplines = usuario_disciplina
