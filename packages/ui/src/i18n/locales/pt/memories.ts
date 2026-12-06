export default {
  title: "Reunir lembranças",
  questions: {
    childhood: "Onde e como {{about}} cresceu?",
    family: "O que você sabe sobre os pais e irmãos de {{about}}?",
    work: "Qual era a profissão de {{about}}, e como era um dia comum?",
    partner: "Como {{about}} conheceu o parceiro ou a parceira?",
    places: "Onde {{about}} morou? Houve mudanças ou até uma emigração?",
    character: "Como {{about}} era como pessoa? O que era típico?",
    story: "Que história sobre {{about}} é contada sempre de novo na família?",
    names: "{{about}} tinha um apelido ou era chamado por outro nome?",
    traditions: "Que receitas, músicas ou costumes lembram você de {{about}}?",
    memory: "Qual é a sua lembrança mais bonita de {{about}}?",
    dates:
      "Você sabe datas que ainda faltam: nascimento, casamento, morte, túmulo?",
    photos:
      "Existem fotos ou documentos de {{about}}? Você pode anexá-los abaixo.",
  },
  compose: {
    about: "Lembranças de",
    lead: "Faça a um parente algumas perguntas sobre {{about}}. Ele ou ela responde com calma no navegador, sem conta e sem o Urahn, e devolve as respostas em um arquivo.",
    to: "Quem recebe as perguntas?",
    toPlaceholder: "Tia Hilda",
    from: "Seu nome",
    fromPlaceholder: "Como a família conhece você",
    questions: "Perguntas",
    own: "Perguntas próprias",
    ownPlaceholder: "Uma pergunta por linha",
    create: "Criar link",
    link: "Link para as perguntas",
    copy: "Copiar",
    copied: "Link copiado",
    share: "Compartilhar…",
    mail: "Por e-mail",
    shareText: "Algumas perguntas sobre {{about}}",
    mailSubject: "Algumas perguntas sobre {{about}}",
    mailBody:
      "Olá, {{to}},\n\nestou reunindo lembranças de {{about}} para a nossa história de família. Você responde algumas perguntas? Funciona no navegador, sem cadastro:\n\n{{link}}\n\nNo fim, você salva um arquivo e me envia.\n\nObrigado!\n{{from}}",
    linkHint:
      "As perguntas estão dentro do próprio link ({{count}} caracteres). Quem tiver o link pode lê-las; envie só para quem deve responder.",
    private:
      "Nenhum servidor guarda perguntas nem respostas. O navegador nunca envia a parte depois do “#”, e as respostas chegam a você como arquivo.",
    step1: "Crie o link e envie, por e-mail ou mensagem.",
    step2: "As respostas voltam como arquivo.",
    step3:
      "“Abrir respostas” mostra tudo como rascunho: você escolhe o que entra na árvore.",
    openAnswers: "Abrir respostas",
    notAnswers: "Este arquivo não contém respostas a um questionário.",
  },
  answers: {
    title: "Respostas de {{name}}",
    person: "Atribuir a",
    lead_one:
      "{{name}} respondeu {{count}} pergunta sobre {{about}}. Escolha o que entra na árvore.",
    lead_other:
      "{{name}} respondeu {{count}} perguntas sobre {{about}}. Escolha o que entra na árvore.",
    take: "Adicionar como nota",
    photos_one: "{{count}} foto",
    photos_other: "{{count}} fotos",
    takePhotos: "Adicionar fotos",
    photosTaken: "Fotos adicionadas",
    sourceTitle: "Questionário respondido por {{name}} ({{date}})",
    saveHint:
      "Salvar adiciona cada resposta escolhida como nota, e a fonte “{{source}}” com o texto completo como citação.",
    none: "Nenhuma resposta aberta",
    noneHint: "Abra um arquivo de respostas em “Reunir lembranças”.",
  },
  answer: {
    kicker: "Perguntas de {{from}}",
    title: "Lembranças de {{about}}",
    intro:
      "{{from}} está reunindo lembranças de {{about}} para a história da família. Responda o que você souber. Cada resposta ajuda, mesmo curta, e você pode deixar perguntas em branco.",
    private:
      "Suas respostas ficam neste aparelho até você mesmo enviar o arquivo para {{from}}. Nada vai para um servidor.",
    yourName: "Seu nome",
    photos: "Fotos e documentos",
    photosHint: "As fotos são reduzidas para o arquivo ficar fácil de enviar.",
    addPhotos: "Adicionar fotos",
    removePhoto: "Remover {{name}}",
    finish: "Salvar respostas",
    finishHint:
      "Depois envie o arquivo para {{from}}, por exemplo por e-mail ou mensagem.",
    done: {
      shared: "Obrigado! As respostas estão a caminho de {{from}}.",
      saved:
        "Obrigado! O arquivo está nos seus downloads. Envie para {{from}}.",
    },
    fileName: "Respostas de {{name}}",
    unreadable: "Este link está incompleto",
    unreadableHint:
      "Talvez tenha sido cortado ao copiar. Peça para enviarem de novo.",
  },
};
