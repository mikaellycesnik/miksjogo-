const canvas = document.getElementById("telaJogo");
const ctx = canvas.getContext("2d");
const textoDistancia = document.getElementById("distancia");

let jogoAcabou = false;
let distancia = 0;

let carro = {
    x: 150,
    y: 300,
    largura: 110,
    altura: 35,
    velocidade: 0,
    angulo: 0 // Inclinação do carro nas subidas e descidas
};

let ovo = {
    x: 205,
    y: 280,
    raio: 16,
    velocidadeX: 0,
    velocidadeY: 0
};

let teclas = {};
window.addEventListener("keydown", (e) => teclas[e.key] = true);
window.addEventListener("keyup", (e) => teclas[e.key] = false);

// Lista com os tipos de terreno (a estrada variada!)
const tiposDeTerreno = [
    { tipo: "reta", largura: 350, altura: 0 },
    { tipo: "quebraMolas", largura: 90, altura: -22 },
    { tipo: "reta", largura: 200, altura: 0 },
    { tipo: "morroGrande", largura: 450, altura: -95 },
    { tipo: "buraco", largura: 160, altura: 45 },
    { tipo: "reta", largura: 250, altura: 0 },
    { tipo: "morroPequeno", largura: 300, altura: -45 },
    { tipo: "quebraMolas", largura: 80, altura: -20 },
    { tipo: "buraco", largura: 140, altura: 40 }
];

// Monta uma estrada longa juntando vários trechos variados
let estrada = [];
function gerarEstrada() {
    estrada = [];
    let xAtual = 0;
    // Começa com uma reta segura para o carro arrancar
    estrada.push({ xInicio: 0, xFim: 500, tipo: "reta", altura: 0 });
    xAtual = 500;

    for (let i = 0; i < 60; i++) {
        // Escolhe um obstáculo variado da lista
        let trecho = tiposDeTerreno[i % tiposDeTerreno.length];
        estrada.push({
            xInicio: xAtual,
            xFim: xAtual + trecho.largura,
            tipo: trecho.tipo,
            altura: trecho.altura
        });
        xAtual += trecho.largura;
    }
}
gerarEstrada();

// Descobre a altura exata do chão em qualquer ponto da pista
function alturaDoChao(posicaoX) {
    let posTotal = posicaoX + distancia;
    let baseChao = 320;

    for (let trecho of estrada) {
        if (posTotal >= trecho.xInicio && posTotal <= trecho.xFim) {
            if (trecho.tipo === "reta") {
                return baseChao;
            }
            // Calcula o formato suave da curva (morro, buraco ou quebra-molas)
            let progresso = (posTotal - trecho.xInicio) / (trecho.xFim - trecho.xInicio);
            let curva = Math.sin(progresso * Math.PI);
            return baseChao + (trecho.altura * curva);
        }
    }
    return baseChao;
}

function atualizar() {
    if (jogoAcabou) return;

    // 1. Acelerar e frear
    if (teclas["ArrowRight"]) {
        carro.velocidade += 0.35;
    } else if (teclas["ArrowLeft"]) {
        carro.velocidade -= 0.35;
    } else {
        carro.velocidade *= 0.95;
    }

    if (carro.velocidade > 9) carro.velocidade = 9;
    if (carro.velocidade < -5) carro.velocidade = -5;

    distancia += carro.velocidade;
    if (distancia < 0) distancia = 0;
    textoDistancia.innerText = Math.floor(distancia / 10);

    // 2. Calcula a altura das duas rodas para inclinar o carro
    let rodaTrasX = carro.x + 20;
    let rodaFrenteX = carro.x + carro.largura - 20;
    let rodaTrasY = alturaDoChao(rodaTrasX);
    let rodaFrenteY = alturaDoChao(rodaFrenteX);

    // O meio do carro fica entre as duas rodas
    carro.y = (rodaTrasY + rodaFrenteY) / 2 - carro.altura;
    // Calcula o ângulo de inclinação do carro
    carro.angulo = Math.atan2(rodaFrenteY - rodaTrasY, rodaFrenteX - rodaTrasX);

    // 3. Física do Ovo (Inércia + Inclinação do carro!)
    // Se o carro empina para cima, o ovo escorrega para trás por causa da gravidade
    let forcaDaRampa = Math.sin(carro.angulo) * 0.45;
    ovo.velocidadeX += forcaDaRampa - (carro.velocidade * 0.035);
    ovo.velocidadeX *= 0.93;
    ovo.x += ovo.velocidadeX;

    // Verifica se o ovo bateu nas pequenas bordas do carro
    let limiteEsquerdo = carro.x + 12;
    let limiteDireito = carro.x + carro.largura - 12;

    if (ovo.y >= carro.y - ovo.raio - 5 && ovo.y <= carro.y + 10) {
        // Se bater na borda de trás
        if (ovo.x - ovo.raio < limiteEsquerdo && ovo.x > carro.x - 5) {
            if (Math.abs(ovo.velocidadeX) > 3.2) {
                // Bateu forte demais! Pula por cima da borda
                ovo.velocidadeY = -4;
            } else {
                // A borda segurou o ovo!
                ovo.x = limiteEsquerdo + ovo.raio;
                ovo.velocidadeX *= -0.4;
            }
        }
        // Se bater na borda da frente
        if (ovo.x + ovo.raio > limiteDireito && ovo.x < carro.x