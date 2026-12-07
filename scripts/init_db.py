"""Inicializa o banco SQLite local da TDE1."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from dotenv import load_dotenv

load_dotenv()

from app import create_app, db
from app.models.curso import Curso
from app.models.disciplina import Disciplina
from app.models.usuario import Usuario
from app.models.avaliacao import TemplateAvaliacao

DEMO_CURSOS = [
    ("Engenharia de Software", "Curso de graduação em Engenharia de Software", "presencial"),
    ("Sistemas de Informação", "Curso de graduação em Sistemas de Informação", "EAD"),
    ("Ciência da Computação", "Curso de graduação em Ciência da Computação", "semi-presencial"),
]

DEMO_DISCIPLINAS = [
    ("Programação Web", "Desenvolvimento de aplicações web", 80, "Noturno", "Engenharia de Software"),
    ("Banco de Dados", "Teoria e prática de banco de dados", 60, "Vespertino", "Engenharia de Software"),
    ("Estrutura de Dados", "Algoritmos e estruturas de dados", 80, "Noturno", "Sistemas de Informação"),
    ("Engenharia de Requisitos", "Levantamento e modelagem de requisitos", 60, "Vespertino", "Sistemas de Informação"),
    ("Inteligência Artificial", "Fundamentos de IA e aprendizado de máquina", 80, "Noturno", "Ciência da Computação"),
]


def seed_admin():
    email = os.getenv('ADMIN_EMAIL', 'admin@email.com').strip().lower()
    password = os.getenv('ADMIN_PASSWORD', 'admin123')

    existing = db.session.execute(
        db.select(Usuario).filter_by(email=email)
    ).scalar_one_or_none()
    if existing is not None:
        print(f"[seed] admin já existe: {email} (senha preservada)")
        return

    admin = Usuario(nome='Administrador', email=email, tipo='admin')
    admin.set_password(password)
    db.session.add(admin)
    db.session.commit()
    print(f"[seed] admin criado: {email} (senha temporária; altere após o primeiro login)")


def seed_cursos():
    if db.session.execute(db.select(Curso)).first() is not None:
        print("[seed] cursos já existem; nada a inserir")
        return

    for nome, descricao, formato in DEMO_CURSOS:
        db.session.add(Curso(nome=nome, descricao=descricao, formato_aula=formato))
    db.session.commit()
    print(f"[seed] {len(DEMO_CURSOS)} cursos inseridos")


def seed_disciplinas():
    if db.session.execute(db.select(Disciplina)).first() is not None:
        print("[seed] disciplinas já existem; nada a inserir")
        return

    cursos = {
        c.nome: c
        for c in db.session.execute(db.select(Curso)).scalars().all()
    }
    for nome, descricao, carga, turno, curso_nome in DEMO_DISCIPLINAS:
        curso = cursos.get(curso_nome)
        if curso is None:
            print(f"[seed] curso '{curso_nome}' não encontrado; disciplina '{nome}' ignorada")
            continue
        db.session.add(Disciplina(
            nome=nome,
            descricao=descricao,
            carga_horaria=carga,
            turno=turno,
            curso_id=curso.id,
        ))
    db.session.commit()
    print(f"[seed] {len(DEMO_DISCIPLINAS)} disciplinas processadas")

def seed_autor_e_template():
    autor_email = os.getenv('AUTOR_EMAIL', 'autor@email.com').strip().lower()
    autor_pass = os.getenv('AUTOR_PASSWORD', 'autor123')

    existing = db.session.execute(
        db.select(Usuario).filter_by(email=autor_email)
    ).scalar_one_or_none()

    if existing is None:
        autor = Usuario(nome='Professor Autor', email=autor_email, tipo='autor')
        autor.set_password(autor_pass)
        
        curso = db.session.execute(db.select(Curso)).scalars().first()
        disc = db.session.execute(db.select(Disciplina)).scalars().first()
        if curso:
            autor.cursos.append(curso)
        if disc:
            autor.disciplinas.append(disc)
            
        db.session.add(autor)
        db.session.commit()
        print(f"[seed] autor criado: {autor_email}")
    
    if db.session.execute(db.select(TemplateAvaliacao)).first() is None:
        db.session.add(TemplateAvaliacao(nome="Template Oficial Institucional", nome_arquivo="template_oficial"))
        db.session.commit()
        print("[seed] template padrão inserido")


def main():
    app = create_app()
    with app.app_context():
        print(f"[seed] banco: {app.config['SQLALCHEMY_DATABASE_URI']}")
        db.create_all()
        seed_admin()
        seed_cursos()
        seed_disciplinas()
        seed_autor_e_template()
    print("[seed] concluído. Nenhum dado existente foi apagado.")


if __name__ == '__main__':
    main()