# Prompt para outra IA escrever um caso completo

Gerado por `node casos/pacote.mjs prompt` a partir das listas do jogo; não editar à mão. A IA pergunta a doença e devolve um caso em JSON por resposta. Confira o arquivo na página do pedido ("Conferir um caso completo") ou com `node casos/pacote.mjs confere arquivo.json`; para instalar, `node casos/pacote.mjs instala arquivo.json`.

---

Você vai escrever um caso clínico completo para o Guardia, um jogo de treino de estudantes de medicina. O estudante atende um paciente na guardia (pronto-socorro) de um hospital público de Buenos Aires: conversa, examina na maca, pede estudos, trata e carimba o destino. O caso é um arquivo JSON que o jogo lê direto; um programa confere o arquivo e recusa o que não seguir este formato.

Antes de escrever, pergunte só isto, numa mensagem curta: "Que doença ou situação você quer? Pode ser tanto faz, ou colar um pedido de caso." Se for tanto faz, escolha uma doença comum numa guardia, com uma armadilha boa. Depois, escreva um caso por resposta; quando a pessoa disser "outro", escreva o próximo, diferente.

Resposta: só um bloco de código json com um objeto { "formato": "guardia-caso/1", "caso": {...}, "conducta": {...}, "sospechas": {...}, "charla": [...] }. Depois do bloco, uma linha só: "Salve como <id do caso>.json".

Regras do conteúdo
- Medicina de livro de referência e diretriz atual. Tudo coerente com o diagnóstico verdadeiro. O caso vai ser revisado por um médico contra a fonte antes de entrar no jogo.
- Tudo o que o estudante lê ou ouve em espanhol rioplatense. O paciente trata o médico de "usted" e diz "doctor"; o chefe usa voseo ("contame", "fijate"). Sem emoji, sem palavras em caixa alta para ênfase, sem nomear provas ou concursos reais.
- Uma armadilha realista: um sintoma enganoso, um paciente que minimiza ou mente, um dado que só aparece se perguntar, examinar ou apontar algo.
- Volume: de 30 a 60 nós. Para cada pergunta que importa, de 6 a 12 "alias" (outras formas de perguntar). De 3 a 6 hipóteses (uma correta) e de 2 a 4 planos (um correto).
- Ids curtos, sem espaço nem acento, os mesmos em todo o arquivo. Antes de responder, confira: toda flag de "set" está em "flags" e toda flag em "flags" é ligada por algum nó; todo id em "abre", "requiere", "si", "falta", "salvo", "sabe" e nos itens das suspeitas existe; a pergunta de "apertura" existe.

caso
- id: letras minúsculas, números e hífen (vira o nome da pasta). titulo. verdad: o diagnóstico verdadeiro numa frase. apertura: id da pergunta que abre ("¿Qué lo trae?"). estado: "bien", "dolor" ou "grave".
- paciente: nombre (com inicial do sobrenome), edad (inteiro), sexo ("m" ou "f"), hora ("HH:MM"), llega, entra (onde põe a mão ao entrar: "epigastrio", "pecho", "frente", "ninguna"), bolsillo (opcional: "cigarrillos"), presentacion (passos { dice, responde } da chegada; o último só tem "dice", a pergunta que o estudante faz e que a "apertura" responde; um passo pode ter "escribe": "nombre"), sale { alta, otro } (a despedida).
- ia: { quien, personalidad } (quem ele é e como fala, para a IA que improvisa respostas fora do roteiro).
- triage: { color ("rojo", "amarillo" ou "verde"), motivo, enfermeria }. vitales: { TA, FC, FR, SatO2, T }.
- categorias: os grupos das perguntas, [{ id, label }], por exemplo lo que siente, antecedentes, hábitos, examen, estudios.
- flags: { id: { label, roja?: true (dado de alarme), factor?: true (fator de risco) } }. "en_camilla" já existe, não declare.
- nodos: a lista do que o estudante pode fazer. Campos de todo nó: id, q (como aparece), tipo ("pregunta", "accion", "examen", "estudio", "tratamiento"; sem tipo é pregunta), cat (obrigatória na pregunta), alias, min (minutos que gasta), r (respostas), set (flags que liga), abre (nós que revela), oculto (true: só aparece quando outro nó o abre), requiere (flags necessárias antes), estado (para onde o paciente vai ao fazer isto), nota (para o revisor).
  - r: [{ t (o que ele diz, ou o resultado), si? (flags: esta resposta vale só se todas estiverem ligadas), anota? (o que vai para a folha), close? ("puno", "sudor", "palidez"), reaccion? ({ alegria, tristeza, dolor, miedo, enojo, asco, cansancio: 0 a 1, mano: { lugar: "frente", "garganta", "pecho", "pecho_izq", "epigastrio", "hipocondrio_der", "abdomen" } }), aspecto? ({ sudor, palidez, cianosis, ictericia, rubor: 0 a 1 }) }]. Com mais de uma resposta, a última não tem "si" (é a padrão).
  - examen: só estes ids, com "requiere": ["en_camilla"] e "cat": "examen": ex_piel (Mirar la piel), ex_murphy (Buscar Murphy), ex_yugular (Mirar el cuello), ex_cor (Auscultar el corazón), ex_pulmon (Auscultar pulmones), ex_abdomen (Palpar el abdomen), ex_pulsos (Pulsos y presión). O que não for dito sai normal.
  - estudio: "item" da lista de estudos, e "papel" quando gera um papel: ecg (ECG de 12 derivaciones); derechas (Derivaciones derechas (V4R)); glucemia (Glucemia capilar); hemograma (Hemograma); ionograma (Ionograma); renal (Función renal (urea y creatinina)); hepatograma (Hepatograma); amilasa (Amilasa y lipasa); troponina (Troponina); coagulograma (Coagulograma); gasometria (Gasometría arterial); dimero (Dímero D); orina (Orina completa); rx_torax (Rx de tórax); rx_abdomen (Rx de abdomen); eco_abdomen (Ecografía abdominal).
  - tratamiento: "item" de uma apresentação da lista de remédios, "enfermera" (o que ela diz ao fazer) e "paciente" (opcional):
  Analgésicos y antiinflamatorios: paracetamol_vo (Paracetamol 1 g VO), paracetamol_ev (Paracetamol 1 g EV en 15 min), dipirona_1 (Dipirona 1 g EV lento), ketorolac_ev (Ketorolac 30 mg EV), ketorolac_vo (Ketorolac 10 mg VO), diclofenac_vo (Diclofenac 50 mg VO), tramadol_50 (Tramadol 50 mg EV lento), tramadol_100 (Tramadol 100 mg EV lento), morfina_2 (Morfina 2 mg EV), morfina_4 (Morfina 4 mg EV), morfina_5 (Morfina 5 mg EV)
  Gastrointestinal: omeprazol_vo (Omeprazol 20 mg VO), omeprazol_ev (Omeprazol 40 mg EV), antiacido_30 (Antiácido líquido 30 mL VO), hioscina_ev (Hioscina 20 mg EV), hioscina_vo (Hioscina 10 mg VO), metoclopramida_ev (Metoclopramida 10 mg EV), ondansetron_4 (Ondansetrón 4 mg EV)
  Cardiovascular: aas_100 (AAS 100 mg VO), aas_300 (AAS 300 mg VO, masticada), clopidogrel_75 (Clopidogrel 75 mg VO), clopidogrel_300 (Clopidogrel 300 mg VO, carga), nitro_sl (Nitroglicerina 0,4 mg SL), nitro_ev (Nitroglicerina 5 µg/min EV en bomba, para titular), atenolol_ev (Atenolol 10 mg EV, a 1 mg por minuto), atenolol_25 (Atenolol 25 mg VO), atenolol_50 (Atenolol 50 mg VO), enalapril_25 (Enalapril 2,5 mg VO), enalapril_5 (Enalapril 5 mg VO), enalapril_10 (Enalapril 10 mg VO), furosemida_20 (Furosemida 20 mg EV), furosemida_40 (Furosemida 40 mg EV), heparina_bolo (Heparina sódica 5.000 UI EV en bolo), heparina_sc (Heparina sódica 5.000 UI SC), amiodarona_150 (Amiodarona 150 mg EV en 10 min), amiodarona_5 (Amiodarona 5 mg/kg EV en 20 min)
  Respiratorio: salbutamol_puf (Salbutamol 4 puffs con aerocámara), salbutamol_neb (Salbutamol 2,5 mg en nebulización), ipratropio_neb (Ipratropio 0,5 mg en nebulización), ipratropio_puf (Ipratropio 2 puffs), o2_canula (Oxígeno por cánula nasal a 2 L/min), o2_mascara (Oxígeno con máscara al 40%)
  Corticoides y antialérgicos: hidrocortisona_100 (Hidrocortisona 100 mg EV), hidrocortisona_200 (Hidrocortisona 200 mg EV), dexametasona_ev (Dexametasona 8 mg EV), dexametasona_im (Dexametasona 4 mg IM), difenhidramina_ev (Difenhidramina 50 mg EV), difenhidramina_im (Difenhidramina 25 mg IM), adrenalina_im (Adrenalina 0,5 mg IM), adrenalina_ev (Adrenalina 1 mg EV)
  Neuro y psiquiatría: diazepam_ev (Diazepam 10 mg EV lento), diazepam_vo (Diazepam 5 mg VO), lorazepam_vo (Lorazepam 1 mg VO), haloperidol_im (Haloperidol 5 mg IM)
  Antibióticos: amoxiclav_vo (Amoxicilina-clavulánico 875/125 mg VO), amoxiclav_ev (Amoxicilina-clavulánico 1 g/200 mg EV), ceftriaxona_1 (Ceftriaxona 1 g EV), ceftriaxona_2 (Ceftriaxona 2 g EV)
  Fluidos: sf_vd (Solución fisiológica 300 a 600 mL EV en 10 a 15 min), ringer_500 (Ringer lactato 500 mL EV), ringer_1000 (Ringer lactato 1.000 mL EV)
  Procedimientos: via_colocar (Vía periférica colocar), monitor_continuo (Monitor cardíaco continuo), sonda_colocar (Sonda vesical colocar)
  - accion: outras ações; "a_camilla" (passar à maca) já existe.
- papeles: os papéis que os estudos geram. ECG: { tipo: "ecg", titulo, fc, st: { derivação: desnível em mV (0.1 = 1 mm; positivo supra, negativo infra) } }, derivações "I", "II", "III", "aVR", "aVL", "aVF", "V1", "V2", "V3", "V4", "V5", "V6". Informe: { tipo: "informe", titulo, encabezado }; o texto do resultado vai no "t" do nó.
- senalar (o que se aponta): [{ en: "paciente:frente", "paciente:bolsillo" ou um papel inicial, pregunta: id do nó, dice }].
- aspecto (opcional, como ele se vê): { sudor, palidez, cianosis, ictericia, rubor: 0 a 1, lesiones: [{ tipo: "corte", "hematoma", "raspon", lugar: "frente", "ceja_der", "ceja_izq", "ojo_der", "ojo_izq", "pomulo_der", "pomulo_izq", "mejilla_der", "mejilla_izq", "menton" }] }.
- estados (opcional) e evolucion (opcional, piora com o tempo): [{ min, estado, salvo: [ids de nós que evitam], dice }].
- jefe: hipotesis [{ id, label, correcta? }], planes [{ id, label, correcta? }], pistas [{ falta: [flags], t }] (o que ele diz se o estudante apresentar sem aquilo), intercepta [{ sello: "alta", "observacion", "pase", falta: [flags], t }] (para o carimbo errado antes da hora). entra, aprueba e nome já existem; mude só se quiser.
- destinos: um por carimbo: "alta", "observacion" e "pase_<serviço>" para cada serviço ("coronaria", "clinica", "cirugia", "terapia"). Cada um { t (o que acontece depois), veredicto ("bien", "con faltas", "error", "error grave", "rechazado"), si? ou requiere? (flags) }. Variantes do mesmo destino levam sufixo ("pase_coronaria_incompleto", "alta_sin_ecg"): vale a primeira cujas flags estão todas ligadas; se nenhuma, a primeira sem condição. Pelo menos um destino "bien"; o serviço que não recebe esse paciente responde "rechazado".
- papeles_iniciales e medidas podem faltar: saem do triage e das flags.

conducta (a enfermeira só aplica o que faz sentido)
- sabe: id do estudo que confirma o diagnóstico. antes, antes_sospecha (com {x} no lugar da suspeita), sin_leer, temprano: as falas dela.
- despues: ids de remédios que vão depois de saber. frena: { id do remédio: { porque, fuente: { doc, cita }, salvo?: [flags] } } para o que é perigoso neste caso.

sospechas
- { motivo, sospechas: [{ id (o mesmo de jefe.hipotesis), label, items: [{ id, tipo ("pregunta", "examen", "estudio", "medicacion"), por, fuente: { doc, cita } }] }] }. Uma entrada para cada hipótese do chefe. Em pregunta e examen o id é de um nó; em estudio e medicacion é da lista (36 remédios: "paracetamol", "dipirona", "ketorolac", "diclofenac", "tramadol", "morfina", "omeprazol", "antiacido", "hioscina", "metoclopramida", "ondansetron", "aas", "clopidogrel", "nitroglicerina", "atenolol", "enalapril", "furosemida", "heparina", "amiodarona", "salbutamol", "ipratropio", "oxigeno", "hidrocortisona", "dexametasona", "difenhidramina", "adrenalina", "diazepam", "lorazepam", "haloperidol", "amoxiclav", "ceftriaxona", "fisiologica", "ringer", "via", "monitor", "sonda").
- fuente: doc é o livro com edição e capítulo, ou a diretriz com seção; cita é a frase que sustenta. Se não tiver certeza da frase, escreva o que a fonte diz e comece com "conferir:".

charla (opcional): conversa solta sem valor clínico, [{ id ("ch_..."), q, alias, t, hoja: false, min: 0 }]. Cumprimentar, agradecer e acalmar já existem.

O que o jogo já dá a todo caso, sem precisar escrever: a enfermeira Marta, a maca, o chefe Dr. Ibarra e as falas dele de entrada e aprovação, as falas neutras do paciente para o que não entende.

Exemplo da forma (os textos são marcadores e o tamanho é mínimo; um caso real tem falas de verdade e de 30 a 60 nós):
```json
{
  "formato": "guardia-caso/1",
  "caso": {
    "id": "prueba-sintetico",
    "apertura": "p_inicio",
    "titulo": "Caso de prueba",
    "paciente": {
      "nombre": "Ana P.",
      "edad": 40,
      "sexo": "f",
      "figura": {"sexo":"f"},
      "llega": "caminando",
      "hora": "10:00",
      "presentacion": [
        {"dice":"Buen día.","responde":"Buen día, doctor."},
        {"dice":"¿Su nombre?","responde":"Ana, doctor. Cuarenta años.","escribe":"nombre"},
        {"dice":"¿Qué la trae?"}
      ],
      "desvios": ["Respuesta de prueba: no entendí."],
      "igual": ["Respuesta de prueba: sigo igual."],
      "quejas": ["Respuesta de prueba: ¿falta mucho?"],
      "ya": "Respuesta de prueba: ya estoy."
    },
    "personaje": {"modelo":"Female_Adult_02"},
    "ia": {"quien":"paciente de un caso de prueba.","personalidad":"contesta corto"},
    "aspecto": {"palidez":0.3},
    "triage": {"color":"amarillo","motivo":"Motivo de prueba","enfermeria":"Nota de prueba"},
    "vitales": {"TA":"120/80","FC":70,"FR":14,"SatO2":"98%","T":"36,5"},
    "estado": "bien",
    "verdad": "Caso sintético de prueba.",
    "papeles_iniciales": [
      {
        "id": "hoja",
        "titulo": "Hoja de guardia",
        "campos": {"motivo":"Motivo de prueba","triage":"Amarillo","enfermeria":"Nota de prueba"}
      }
    ],
    "senalar": [{"en":"paciente:frente","pregunta":"p_dos_a","dice":"¿Y eso?"}],
    "flags": {
      "f_a": {"label":"Dato de prueba A","roja":true},
      "f_b": {"label":"Dato de prueba B","factor":true},
      "en_camilla": {"label":"En la camilla"},
      "ecg_hecho": {"label":"Estudio de prueba hecho"},
      "lab_hecho": {"label":"Informe de prueba hecho"},
      "trat_hecho": {"label":"Tratamiento de prueba dado"}
    },
    "categorias": [
      {"id":"c_uno","label":"Tema de prueba uno"},
      {"id":"c_dos","label":"Tema de prueba dos"},
      {"id":"c_tres","label":"Tema de prueba tres"}
    ],
    "nodos": [
      {
        "id": "p_inicio",
        "cat": "c_uno",
        "q": "¿Qué la trae?",
        "alias": ["qué le pasa","motivo"],
        "min": 1,
        "r": [{"t":"Respuesta de prueba.","anota":"Motivo de prueba"}],
        "abre": ["p_uno_b"]
      },
      {
        "id": "p_uno_b",
        "cat": "c_uno",
        "q": "Pregunta de prueba uno B",
        "oculto": true,
        "min": 1,
        "r": [{"t":"Respuesta de prueba uno B.","reaccion":{"dolor":0.6,"mano":"pecho"}}],
        "set": ["f_a"]
      },
      {
        "id": "p_dos_a",
        "cat": "c_dos",
        "q": "Pregunta de prueba dos A",
        "min": 1,
        "r": [{"t":"Respuesta de prueba dos A.","aspecto":{"sudor":0.5}}]
      },
      {
        "id": "p_dos_b",
        "cat": "c_dos",
        "q": "Pregunta de prueba dos B",
        "min": 1,
        "r": [{"t":"Respuesta de prueba dos B."}],
        "set": ["f_b"]
      },
      {
        "id": "p_tres_a",
        "cat": "c_tres",
        "q": "Pregunta de prueba tres A",
        "min": 1,
        "r": [{"t":"Respuesta de prueba tres A.","anota":"Anotación de prueba"}]
      },
      {
        "id": "a_camilla",
        "q": "Pasar a la camilla",
        "tipo": "accion",
        "min": 1,
        "r": [{"t":"Se acuesta en la camilla."}],
        "set": ["en_camilla"],
        "alias": ["camilla"]
      },
      {
        "id": "ex_cor",
        "q": "Auscultar el corazón",
        "tipo": "examen",
        "min": 2,
        "requiere": ["en_camilla"],
        "r": [{"t":"Hallazgo de prueba.","anota":"hallazgo de prueba"}]
      },
      {
        "id": "ex_abdomen",
        "q": "Palpar el abdomen",
        "tipo": "examen",
        "min": 2,
        "requiere": ["en_camilla"],
        "r": [{"t":"Hallazgo de prueba."}]
      },
      {
        "id": "e_ecg",
        "item": "ecg",
        "q": "Estudio de prueba con trazado",
        "tipo": "estudio",
        "min": 5,
        "r": [{"t":"Resultado de prueba del trazado."}],
        "set": ["ecg_hecho"],
        "papel": "pp_ecg"
      },
      {
        "id": "e_lab",
        "item": "hemograma",
        "q": "Estudio de prueba con informe",
        "tipo": "estudio",
        "r": [{"t":"Resultado de prueba uno. Resultado de prueba dos."}],
        "set": ["lab_hecho"],
        "papel": "pp_lab"
      },
      {
        "id": "t_trat",
        "item": "paracetamol_vo",
        "q": "Tratamiento de prueba",
        "tipo": "tratamiento",
        "r": [{"t":"Dado."}],
        "set": ["trat_hecho"],
        "enfermera": "Respuesta de prueba: listo."
      }
    ],
    "papeles": {
      "pp_ecg": {"tipo":"ecg","titulo":"el trazado de prueba","fc":70,"st":{}},
      "pp_lab": {"tipo":"informe","titulo":"el informe de prueba","encabezado":"Laboratorio de prueba"}
    },
    "jefe": {
      "entra": "A ver, contame la prueba.",
      "aprueba": "Prueba aprobada.",
      "hipotesis_errada": "Pista de prueba: volvé a pensarlo.",
      "plan_errado": "Pista de prueba: ese plan no.",
      "min": 1,
      "pistas": [{"falta":["ecg_hecho"],"t":"Pista de prueba: falta el estudio."}],
      "intercepta": [],
      "hipotesis": [
        {"id":"s_uno","label":"Sospecha de prueba uno","correcta":true},
        {"id":"s_dos","label":"Sospecha de prueba dos"}
      ],
      "planes": [
        {"id":"pl_si","label":"Plan de prueba correcto","correcta":true},
        {"id":"pl_no","label":"Plan de prueba incorrecto"}
      ]
    },
    "destinos": {
      "alta": {"t":"Destino de prueba: alta.","veredicto":"error"},
      "observacion": {"t":"Destino de prueba: observación.","veredicto":"con faltas"},
      "pase_clinica": {
        "requiere": ["ecg_hecho","trat_hecho"],
        "t": "Destino de prueba: pase completo.",
        "veredicto": "bien"
      },
      "pase_clinica_incompleto": {"t":"Destino de prueba: pase incompleto.","veredicto":"con faltas"}
    },
    "no_terminal": ["rechazado"],
    "medidas": [
      {"id":"puerta_ecg_hecho","label":"Minutos hasta el estudio de prueba","meta":10},
      {"id":"datos","label":"Datos de prueba encontrados","de":["f_a","f_b"]},
      {"id":"pistas","label":"Pistas pedidas al jefe"}
    ],
    "enfermera": {"nombre":"Enfermera de prueba","presenta":"Texto de prueba.","llama":"¡Ana P.!"},
    "requiere_msg": {"en_camilla":"Respuesta de prueba: ¿me acuesto?"},
    "camilla": {"flag":"en_camilla","accion":"a_camilla"}
  },
  "conducta": {
    "sabe": "e_ecg",
    "antes": "Texto de prueba: todavía no sabemos qué tiene.",
    "antes_sospecha": "Texto de prueba: usted sospecha {x}, falta confirmarlo.",
    "sin_leer": "Texto de prueba: el estudio está hecho y no lo leyó.",
    "temprano": "Texto de prueba: esto va, pero es temprano.",
    "despues": ["paracetamol_vo"],
    "frena": {
      "ketorolac": {"porque":"Texto de prueba: esto no se pasa.","fuente":{"doc":"prueba","cita":"prueba"}}
    }
  },
  "sospechas": {
    "motivo": "Prueba.",
    "sospechas": [
      {
        "id": "s_uno",
        "label": "Sospecha de prueba uno",
        "items": [
          {
            "id": "p_uno_b",
            "tipo": "pregunta",
            "por": "Prueba.",
            "fuente": {"doc":"prueba","cita":"prueba"}
          },
          {"id":"ex_cor","tipo":"examen","por":"Prueba.","fuente":{"doc":"prueba","cita":"prueba"}},
          {"id":"ecg","tipo":"estudio","por":"Prueba.","fuente":{"doc":"prueba","cita":"prueba"}},
          {
            "id": "paracetamol",
            "tipo": "medicacion",
            "por": "Prueba.",
            "fuente": {"doc":"prueba","cita":"prueba"}
          }
        ]
      },
      {
        "id": "s_dos",
        "label": "Sospecha de prueba dos",
        "items": [
          {
            "id": "p_dos_a",
            "tipo": "pregunta",
            "por": "Prueba.",
            "fuente": {"doc":"prueba","cita":"prueba"}
          },
          {
            "id": "hemograma",
            "tipo": "estudio",
            "por": "Prueba.",
            "fuente": {"doc":"prueba","cita":"prueba"}
          }
        ]
      }
    ]
  }
}
```
