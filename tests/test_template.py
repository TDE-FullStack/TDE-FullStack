import pytest
from app import db
from app.models.avaliacao import TemplateAvaliacao, Avaliacao, AvaliacaoQuestao
from app.models.curso import Curso
from app.models.disciplina import Disciplina
from app.models.questao import Questao
from tests.helpers import auth
from datetime import date

def test_template_crud_admin_only(client, admin_token, user_token):
    payload = {"nome": "Modelo Padrão", "nome_arquivo": "template_padrao"}
    
    res = client.post('/api/templates', json=payload, headers=auth(user_token))
    assert res.status_code == 403
    
    res = client.post('/api/templates', json=payload, headers=auth(admin_token))
    assert res.status_code == 201
    template_id = res.get_json()['id']
    
    res = client.get('/api/templates', headers=auth(user_token))
    assert res.status_code == 200
    response_data = res.get_json()
    assert set(response_data.keys()) == {'items', 'total', 'page', 'size', 'pages'}
    assert len(response_data['items']) >= 1
    
    res = client.delete(f'/api/templates/{template_id}', headers=auth(admin_token))
    assert res.status_code == 204

def test_generate_pdf_endpoint(client, user_token, admin_token, regular_user, app):
    with app.app_context():
        curso = Curso(nome="Computação", formato_aula="presencial")
        db.session.add(curso)
        db.session.commit()

        disc = Disciplina(nome="Banco de Dados", carga_horaria=60, turno="Noturno", curso_id=curso.id)
        db.session.add(disc)
        db.session.commit()

        q = Questao(
            tipo="aberta",
            dificuldade="facil",
            descricao="Defina o que é uma transação ACID.",
            disciplina_id=disc.id,
            autor_id=regular_user.id
        )
        db.session.add(q)
        db.session.commit()

        av = Avaliacao(
            curso_id=curso.id,
            disciplina_id=disc.id,
            autor_id=regular_user.id,
            semestre="2026.2",
            data_avaliacao=date(2026, 12, 1),
            tipo="AV1",
            valor=10.0,
            qtd_multipla_escolha=0,
            qtd_abertas=1
        )
        av.questoes.append(AvaliacaoQuestao(questao_id=q.id, valor_questao=10.0))
        db.session.add(av)

        tmpl = TemplateAvaliacao(nome="Template ABNT", nome_arquivo="abnt_2026")
        db.session.add(tmpl)
        db.session.commit()

        av_id = av.id
        tmpl_id = tmpl.id

    payload = {"template_id": tmpl_id}
    res = client.post(f'/api/evaluations/{av_id}/generate-pdf', json=payload, headers=auth(user_token))
    assert res.status_code == 200
    assert res.content_type == 'application/pdf'


def test_generate_pdf_escapes_special_characters(client, user_token, regular_user, app):
    from app.models.questao import OpcaoQuestao

    with app.app_context():
        curso = Curso(nome="Análise & Desenvolvimento <TI>", formato_aula="presencial")
        db.session.add(curso)
        db.session.commit()

        disc = Disciplina(nome="Algoritmos & Lógica", carga_horaria=60, turno="Noturno", curso_id=curso.id)
        db.session.add(disc)
        db.session.commit()

        q = Questao(
            tipo="multipla_escolha",
            dificuldade="media",
            descricao="Considere x < 5 & y > 2.\nQual expressão é verdadeira?",
            disciplina_id=disc.id,
            autor_id=regular_user.id
        )
        q.opcoes.append(OpcaoQuestao(texto="x < 5 && y > 2", correta=True))
        q.opcoes.append(OpcaoQuestao(texto="x > 10 & y < 0", correta=False))
        db.session.add(q)
        db.session.commit()

        av = Avaliacao(
            curso_id=curso.id,
            disciplina_id=disc.id,
            autor_id=regular_user.id,
            semestre="2026.2",
            data_avaliacao=date(2026, 12, 1),
            tipo="AV1",
            valor=10.0,
            qtd_multipla_escolha=1,
            qtd_abertas=0
        )
        av.questoes.append(AvaliacaoQuestao(questao_id=q.id, valor_questao=10.0))
        db.session.add(av)

        tmpl = TemplateAvaliacao(nome="Modelo A & B", nome_arquivo="gabarito_abnt")
        db.session.add(tmpl)
        db.session.commit()

        av_id = av.id
        tmpl_id = tmpl.id

    res = client.post(
        f'/api/evaluations/{av_id}/generate-pdf',
        json={"template_id": tmpl_id},
        headers=auth(user_token)
    )
    assert res.status_code == 200
    assert res.content_type == 'application/pdf'
