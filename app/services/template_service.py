import io
import os
from xml.sax.saxutils import escape
from flask import send_file
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.units import cm
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_JUSTIFY
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    KeepTogether,
    Image,
)
from app import db
from app.models.avaliacao import TemplateAvaliacao, Avaliacao
from app.models.usuario import Usuario
from app.utils import paginate_response

COR_AZUL_UNIFAN = colors.HexColor('#1E3278')
COR_VERDE_UNIFAN = colors.HexColor('#21A057')
COR_VERDE_TEXTO = colors.HexColor('#167943')
COR_FUNDO_CABECALHO = colors.HexColor('#F2F6FC')
COR_BORDA_SUAVE = colors.HexColor('#CBD5E1')
COR_TEXTO_ESCURO = colors.HexColor('#0F172A')

LOGO_UNIFAN_PATH = os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
    'assets',
    'logo_unifan.png',
)


class TemplateService:
    @staticmethod
    def _escape_text(value):
        if value is None:
            return ''
        return escape(str(value))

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
    def get_all(page=1, size=10):
        paginated = TemplateAvaliacao.query.order_by(TemplateAvaliacao.id).paginate(
            page=page, per_page=size, error_out=False
        )
        return paginate_response(paginated, TemplateService._serialize_template), 200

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
    def _formatar_metadados_tipo(tipo):
        titulos_base = {
            'AV1': '1ª AVALIAÇÃO (AV1)',
            'AV2': '2ª AVALIAÇÃO (AV2)',
            'FINAL': 'AVALIAÇÃO FINAL',
        }
        prefixo = tipo.split('-')[0]
        titulo = titulos_base.get(prefixo, f'AVALIAÇÃO — {tipo}')

        tags = []
        if 'SEGUNDA-CHAMADA' in tipo:
            tags.append('2ª CHAMADA')
        if 'ADAPTADA' in tipo:
            tags.append('VERSÃO ADAPTADA')

        subtitulo_modalidade = ' • '.join(tags) if tags else 'CHAMADA REGULAR'
        is_adaptada = 'ADAPTADA' in tipo
        is_segunda_chamada = 'SEGUNDA-CHAMADA' in tipo
        return titulo, subtitulo_modalidade, is_adaptada, is_segunda_chamada

    @staticmethod
    def _carregar_logo_unifan(estilo_fallback):
        if os.path.isfile(LOGO_UNIFAN_PATH):
            try:
                logo = Image(
                    LOGO_UNIFAN_PATH,
                    width=2.7 * cm,
                    height=2.1 * cm,
                    kind='proportional',
                )
                logo.hAlign = 'CENTER'
                return logo
            except Exception:
                pass
        return Paragraph("<b>UNIFAN</b>", estilo_fallback)

    @staticmethod
    def generate_evaluation_pdf(avaliacao_id, template_id, current_user_id):
        avaliacao = db.session.get(Avaliacao, avaliacao_id)
        if not avaliacao:
            return {"error": "Avaliação não encontrada"}, 404

        user = db.session.get(Usuario, int(current_user_id))
        if not user or (user.tipo != 'admin' and avaliacao.autor_id != user.id):
            return {"error": "Apenas o autor ou admin podem gerar o PDF desta avaliação"}, 403

        template = db.session.get(TemplateAvaliacao, template_id)
        if not template:
            return {"error": "Template não encontrado"}, 404

        titulo_prova, subtitulo_modalidade, is_adaptada, is_segunda_chamada = (
            TemplateService._formatar_metadados_tipo(avaliacao.tipo)
        )
        is_gabarito = 'gabarito' in template.nome_arquivo.lower()

        tam_enunciado = 11.5 if is_adaptada else 10
        leading_enunciado = 16 if is_adaptada else 14
        tam_opcao = 11 if is_adaptada else 9.5

        buffer = io.BytesIO()
        doc = SimpleDocTemplate(
            buffer,
            pagesize=A4,
            leftMargin=1.8 * cm,
            rightMargin=1.8 * cm,
            topMargin=1.6 * cm,
            bottomMargin=1.8 * cm
        )

        styles = getSampleStyleSheet()
        estilo_logo_fallback = ParagraphStyle(
            'LogoFallback',
            parent=styles['Normal'],
            fontName='Helvetica-Bold',
            fontSize=13,
            textColor=COR_AZUL_UNIFAN,
            alignment=TA_CENTER,
        )
        estilo_nome_ies = ParagraphStyle(
            'NomeIES',
            parent=styles['Normal'],
            fontName='Helvetica-Bold',
            fontSize=8.5,
            textColor=COR_AZUL_UNIFAN,
            alignment=TA_CENTER,
            leading=11,
            spaceAfter=3,
        )
        estilo_titulo_prova = ParagraphStyle(
            'TituloProva',
            parent=styles['Normal'],
            fontName='Helvetica-Bold',
            fontSize=12.5,
            textColor=COR_AZUL_UNIFAN,
            alignment=TA_CENTER,
            leading=15,
            spaceAfter=3,
        )
        estilo_subtitulo = ParagraphStyle(
            'Subtitulo',
            parent=styles['Normal'],
            fontName='Helvetica-Bold',
            fontSize=8.5,
            textColor=COR_VERDE_TEXTO,
            alignment=TA_CENTER,
            leading=11,
        )
        estilo_celula = ParagraphStyle(
            'Celula',
            parent=styles['Normal'],
            fontName='Helvetica',
            fontSize=9,
            textColor=COR_TEXTO_ESCURO,
            leading=12,
        )
        estilo_instrucoes = ParagraphStyle(
            'Instrucoes',
            parent=styles['Normal'],
            fontName='Helvetica-Oblique',
            fontSize=8.5,
            textColor=colors.HexColor('#334155'),
            leading=11,
        )
        estilo_questao_titulo = ParagraphStyle(
            'QuestaoTitulo',
            parent=styles['Normal'],
            fontName='Helvetica-Bold',
            fontSize=10,
            textColor=COR_AZUL_UNIFAN,
            spaceBefore=6,
            spaceAfter=4,
        )
        estilo_enunciado = ParagraphStyle(
            'Enunciado',
            parent=styles['Normal'],
            fontName='Helvetica',
            fontSize=tam_enunciado,
            leading=leading_enunciado,
            textColor=COR_TEXTO_ESCURO,
            alignment=TA_LEFT if is_adaptada else TA_JUSTIFY,
            spaceAfter=6,
        )
        estilo_opcao = ParagraphStyle(
            'Opcao',
            parent=styles['Normal'],
            fontName='Helvetica',
            fontSize=tam_opcao,
            leading=tam_opcao + 4,
            textColor=COR_TEXTO_ESCURO,
            leftIndent=14,
            spaceAfter=4 if is_adaptada else 3,
        )

        elementos = []

        largura_util = A4[0] - 3.6 * cm
        data_formatada = avaliacao.data_avaliacao.strftime('%d/%m/%Y')
        valor_formatado = f"{avaliacao.valor:.1f}".replace('.', ',')

        esc = TemplateService._escape_text
        logo_elemento = TemplateService._carregar_logo_unifan(estilo_logo_fallback)

        bloco_titulo_unifan = [
            Paragraph("CENTRO UNIVERSITÁRIO NOBRE — UNIFAN", estilo_nome_ies),
            Paragraph(
                f"{esc(titulo_prova)}{' — [GABARITO DO DOCENTE]' if is_gabarito else ''}",
                estilo_titulo_prova,
            ),
            Paragraph(
                f"{esc(subtitulo_modalidade)} • Modelo: {esc(template.nome)}",
                estilo_subtitulo,
            ),
        ]

        largura_col_logo = 3.4 * cm
        tabela_topo = Table(
            [[logo_elemento, bloco_titulo_unifan]],
            colWidths=[largura_col_logo, largura_util - largura_col_logo],
        )
        tabela_topo.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (0, 0), colors.white),
            ('BACKGROUND', (1, 0), (1, 0), COR_FUNDO_CABECALHO),
            ('LINEAFTER', (0, 0), (0, 0), 0.75, COR_BORDA_SUAVE),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('ALIGN', (0, 0), (0, 0), 'CENTER'),
            ('TOPPADDING', (0, 0), (-1, -1), 7),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 7),
            ('LEFTPADDING', (0, 0), (-1, -1), 8),
            ('RIGHTPADDING', (0, 0), (-1, -1), 8),
        ]))

        rotulo = lambda texto: f"<font color='#1E3278'><b>{texto}</b></font>"

        cabecalho_dados = [
            [tabela_topo, '', ''],
            [
                Paragraph(f"{rotulo('Curso:')} {esc(avaliacao.curso.nome)}", estilo_celula),
                Paragraph(f"{rotulo('Semestre:')} {esc(avaliacao.semestre)}", estilo_celula),
                Paragraph(f"{rotulo('Data:')} {data_formatada}", estilo_celula),
            ],
            [
                Paragraph(f"{rotulo('Disciplina:')} {esc(avaliacao.disciplina.nome)}", estilo_celula),
                Paragraph(f"{rotulo('Docente:')} {esc(avaliacao.autor.nome)}", estilo_celula),
                Paragraph(f"{rotulo('Valor:')} {valor_formatado} pts", estilo_celula),
            ],
            [
                Paragraph(f"{rotulo('Estudante:')} ____________________________________", estilo_celula),
                Paragraph(f"{rotulo('Matrícula:')} _______________", estilo_celula),
                Paragraph(f"{rotulo('Nota:')} _________", estilo_celula),
            ],
        ]

        tabela_cabecalho = Table(
            cabecalho_dados,
            colWidths=[largura_util * 0.50, largura_util * 0.28, largura_util * 0.22],
        )
        tabela_cabecalho.setStyle(TableStyle([
            ('SPAN', (0, 0), (2, 0)),
            ('LEFTPADDING', (0, 0), (2, 0), 0),
            ('RIGHTPADDING', (0, 0), (2, 0), 0),
            ('TOPPADDING', (0, 0), (2, 0), 0),
            ('BOTTOMPADDING', (0, 0), (2, 0), 0),
            ('BOX', (0, 0), (-1, -1), 1.1, COR_AZUL_UNIFAN),
            ('LINEBELOW', (0, 0), (2, 0), 1.1, COR_AZUL_UNIFAN),
            ('INNERGRID', (0, 1), (-1, -1), 0.5, COR_BORDA_SUAVE),
            ('TOPPADDING', (0, 1), (-1, -1), 6),
            ('BOTTOMPADDING', (0, 1), (-1, -1), 6),
            ('LEFTPADDING', (0, 1), (-1, -1), 8),
            ('RIGHTPADDING', (0, 1), (-1, -1), 8),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ]))
        elementos.append(tabela_cabecalho)
        elementos.append(Spacer(1, 0.3 * cm))

        extras_instrucao = []
        if is_segunda_chamada:
            extras_instrucao.append("Aplicação vinculada a requerimento deferido de Segunda Chamada.")
        if is_adaptada:
            extras_instrucao.append("Instrumento formatado com fonte ampliada e espaçamento adaptado.")

        instrucoes_texto = (
            f"{rotulo('Instruções:')} Leia atentamente cada questão antes de responder. "
            "Questões objetivas possuem apenas uma alternativa correta e não permitem rasuras. "
            "Respostas discursivas devem ser redigidas com caneta esferográfica azul ou preta. "
            + " ".join(extras_instrucao)
        )
        tabela_instrucoes = Table(
            [[Paragraph(instrucoes_texto, estilo_instrucoes)]],
            colWidths=[largura_util]
        )
        tabela_instrucoes.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#F8FAFC')),
            ('BOX', (0, 0), (-1, -1), 0.5, COR_BORDA_SUAVE),
            ('LINEBEFORE', (0, 0), (0, -1), 2.5, COR_VERDE_UNIFAN),
            ('TOPPADDING', (0, 0), (-1, -1), 5),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
            ('LEFTPADDING', (0, 0), (-1, -1), 8),
            ('RIGHTPADDING', (0, 0), (-1, -1), 8),
        ]))
        elementos.append(tabela_instrucoes)
        elementos.append(Spacer(1, 0.5 * cm))

        letras = ['A', 'B', 'C', 'D', 'E', 'F']
        for idx, aq in enumerate(avaliacao.questoes, start=1):
            q = aq.questao
            nota_q = f"{aq.valor_questao:.1f}".replace('.', ',')
            bloco_questao = []

            bloco_questao.append(
                Paragraph(f"QUESTÃO {idx:02d} ({nota_q} pontos)", estilo_questao_titulo)
            )
            enunciado_html = esc(q.descricao).replace('\n', '<br/>')
            bloco_questao.append(Paragraph(enunciado_html, estilo_enunciado))

            if q.tipo == 'multipla_escolha':
                for op_idx, op in enumerate(q.opcoes):
                    letra = letras[op_idx] if op_idx < len(letras) else '-'
                    texto_opcao = esc(op.texto)
                    if is_gabarito and op.correta:
                        texto_op = f"<b><font color='#167943'>({letra}) {texto_opcao} [CORRETA]</font></b>"
                    else:
                        texto_op = f"<b><font color='#1E3278'>({letra})</font></b> {texto_opcao}"
                    bloco_questao.append(Paragraph(texto_op, estilo_opcao))
            else:
                if is_gabarito:
                    bloco_questao.append(
                        Paragraph(
                            "<i><font color='#475569'>[Questão discursiva — correção conforme critérios do docente]</font></i>",
                            estilo_opcao
                        )
                    )
                else:
                    qtd_linhas = 6 if is_adaptada else 5
                    altura_linha = 0.75 * cm if is_adaptada else 0.65 * cm
                    linhas_resposta = [[''] for _ in range(qtd_linhas)]
                    tabela_linhas = Table(
                        linhas_resposta,
                        colWidths=[largura_util],
                        rowHeights=[altura_linha] * qtd_linhas
                    )
                    tabela_linhas.setStyle(TableStyle([
                        ('LINEBELOW', (0, 0), (-1, -1), 0.5, colors.HexColor('#94A3B8')),
                    ]))
                    bloco_questao.append(Spacer(1, 0.1 * cm))
                    bloco_questao.append(tabela_linhas)

            bloco_questao.append(Spacer(1, 0.45 * cm))
            elementos.append(KeepTogether(bloco_questao))

        def desenhar_rodape(canvas_obj, doc_obj):
            canvas_obj.saveState()
            canvas_obj.setStrokeColor(COR_AZUL_UNIFAN)
            canvas_obj.setLineWidth(0.75)
            canvas_obj.line(1.8 * cm, 1.55 * cm, A4[0] - 1.8 * cm, 1.55 * cm)
            canvas_obj.setFont('Helvetica', 8)
            canvas_obj.setFillColor(colors.HexColor('#475569'))
            canvas_obj.drawString(
                1.8 * cm,
                1.1 * cm,
                f"UNIFAN • {avaliacao.disciplina.nome} • {avaliacao.tipo} ({avaliacao.semestre})"
            )
            canvas_obj.setFillColor(COR_AZUL_UNIFAN)
            canvas_obj.drawRightString(A4[0] - 1.8 * cm, 1.1 * cm, f"Página {doc_obj.page}")
            canvas_obj.restoreState()

        doc.build(elementos, onFirstPage=desenhar_rodape, onLaterPages=desenhar_rodape)
        buffer.seek(0)

        filename = f"avaliacao_{avaliacao.id}_{template.nome_arquivo}.pdf"
        return send_file(
            buffer,
            as_attachment=True,
            download_name=filename,
            mimetype='application/pdf'
        )