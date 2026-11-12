import os
import io
from flask import send_file
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from app import db
from app.models.avaliacao import TemplateAvaliacao, Avaliacao
from app.models.usuario import Usuario

class TemplateService:
    @staticmethod
    def _serialize_template(t):
        return {
            "id": t.id,
            "nome": t.nome,
            "nome_arquivo": t.nome_arquivo
        }

    @staticmethod
    def create(data):
        if not isinstance(data, dict):
            return {"error": "Dados inválidos"}, 400

        nome = data.get('nome')
        nome_arquivo = data.get('nome_arquivo')

        if not isinstance(nome, str) or not nome.strip() or len(nome) > 255:
            return {"error": "nome é obrigatório e deve ter até 255 caracteres"}, 400
        if not isinstance(nome_arquivo, str) or not nome_arquivo.strip() or len(nome_arquivo) > 255:
            return {"error": "nome_arquivo é obrigatório e deve ter até 255 caracteres"}, 400

        template = TemplateAvaliacao(nome=nome.strip(), nome_arquivo=nome_arquivo.strip())
        db.session.add(template)
        db.session.commit()
        return {"message": "Template criado com sucesso", "id": template.id}, 201

    @staticmethod
    def get_all():
        templates = TemplateAvaliacao.query.all()
        return [TemplateService._serialize_template(t) for t in templates], 200

    @staticmethod
    def update(template_id, data):
        template = db.session.get(TemplateAvaliacao, template_id)
        if not template:
            return {"error": "Template não encontrado"}, 404

        if not isinstance(data, dict) or not data:
            return {"error": "Dados inválidos"}, 400

        if 'nome' in data:
            nome = data['nome']
            if not isinstance(nome, str) or not nome.strip() or len(nome) > 255:
                return {"error": "nome inválido"}, 400
            template.nome = nome.strip()

        if 'nome_arquivo' in data:
            nome_arquivo = data['nome_arquivo']
            if not isinstance(nome_arquivo, str) or not nome_arquivo.strip() or len(nome_arquivo) > 255:
                return {"error": "nome_arquivo inválido"}, 400
            template.nome_arquivo = nome_arquivo.strip()

        db.session.commit()
        return {"message": "Template atualizado com sucesso"}, 200

    @staticmethod
    def delete(template_id):
        template = db.session.get(TemplateAvaliacao, template_id)
        if not template:
            return {"error": "Template não encontrado"}, 404

        db.session.delete(template)
        db.session.commit()
        return None, 204

    @staticmethod
    def generate_evaluation_pdf(avaliacao_id, template_id, current_user_id):
        avaliacao = db.session.get(Avaliacao, avaliacao_id)
        if not avaliacao:
            return {"error": "Avaliação não encontrada"}, 404

        user = db.session.get(Usuario, int(current_user_id))
        if user.tipo != 'admin' and avaliacao.autor_id != user.id:
            return {"error": "Apenas o autor ou admin podem gerar o PDF desta avaliação"}, 403

        template = db.session.get(TemplateAvaliacao, template_id)
        if not template:
            return {"error": "Template não encontrado"}, 404

        buffer = io.BytesIO()
        pdf = canvas.Canvas(buffer, pagesize=letter)
        largura, altura = letter

        y = altura - 50
        
        pdf.setFont("Helvetica-Bold", 14)
        pdf.drawCentredString(largura / 2, y, f"AVALIAÇÃO: {avaliacao.tipo}")
        y -= 25

        pdf.setFont("Helvetica", 10)
        pdf.drawString(50, y, f"Template: {template.nome}")
        pdf.drawString(350, y, f"Semestre: {avaliacao.semestre}")
        y -= 15
        pdf.drawString(50, y, f"Curso: {avaliacao.curso.nome}")
        pdf.drawString(350, y, f"Data da Prova: {avaliacao.data_avaliacao.strftime('%d/%m/%Y')}")
        y -= 15
        pdf.drawString(50, y, f"Disciplina: {avaliacao.disciplina.nome}")
        pdf.drawString(350, y, f"Docente: {avaliacao.autor.nome}")
        y -= 15
        pdf.drawString(50, y, f"Valor Total: {avaliacao.valor} pontos")
        y -= 20
        pdf.line(50, y, largura - 50, y)
        y -= 25
        
        pdf.setFont("Helvetica-Bold", 11)
        pdf.drawString(50, y, "QUESTÕES DA AVALIAÇÃO:")
        y -= 20

        for idx, aq in enumerate(avaliacao.questoes, start=1):
            if y < 80:
                pdf.showPage()
                y = altura - 50

            q = aq.questao
            pdf.setFont("Helvetica-Bold", 10)
            pdf.drawString(50, y, f"Questão {idx} ({aq.valor_questao} pts) - [{q.tipo.upper()}]:")
            y -= 15

            pdf.setFont("Helvetica", 9)
            pdf.drawString(60, y, f"{q.descricao}")
            y -= 15

            if q.tipo == 'multipla_escolha':
                letras = ['A', 'B', 'C', 'D', 'E', 'F']
                for op_idx, op in enumerate(q.opcoes):
                    letra = letras[op_idx] if op_idx < len(letras) else '-'
                    pdf.drawString(70, y, f"({letra}) {op.texto}")
                    y -= 12
            else:
                y -= 30

            y -= 10

        pdf.save()
        buffer.seek(0)

        filename = f"avaliacao_{avaliacao.id}_{template.nome_arquivo}.pdf"
        return send_file(
            buffer,
            as_attachment=True,
            download_name=filename,
            mimetype='application/pdf'
        )