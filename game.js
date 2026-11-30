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
    angulo: 0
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

let estrada = [];
function gerarEstrada() {
    estrada = [];
    let xAtual = 0;
    estrada.push({ xInicio: 0, xFim: 500, tipo: "reta", altura: 0 });
    xAtual = 500;

    for (let i = 0; i < 60; i++) {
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

function alturaDoChao(posicaoX) {
    let posTotal = posicaoX + distancia;
    let baseChao = 320;

    for (let trecho of estrada) {
        if (posTotal >= trecho.xInicio && posTotal <= trecho.xFim) {
            if (trecho.tipo === "reta") {
                return baseChao;
            }
            let progresso = (posTotal - trecho.xInicio) / (trecho.xFim - trecho.xInicio);
            let curva = Math.sin(progresso * Math.PI);
            return baseChao + (trecho.altura * curva);
        }
    }
    return baseChao;
}

function atualizar() {
    if (jogoAcabou) return;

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

    let rodaTrasX = carro.x + 20;
    let rodaFrenteX = carro.x + carro.largura - 20;
    let rodaTrasY = alturaDoChao(rodaTrasX);
    let rodaFrenteY = alturaDoChao(rodaFrenteX);

    carro.y = (rodaTrasY + rodaFrenteY) / 2 - carro.altura;
    carro.angulo = Math.atan2(rodaFrenteY - rodaTrasY, rodaFrenteX - rodaTrasX);

    let forcaDaRampa = Math.sin(carro.angulo) * 0.45;
    ovo.velocidadeX += forcaDaRampa - (carro.velocidade * 0.035);
    ovo.velocidadeX *= 0.93;
    ovo.x += ovo.velocidadeX;

    let limiteEsquerdo = carro.x + 12;
    let limiteDireito = carro.x + carro.largura - 12;

    if (ovo.y >= carro.y - ovo.raio - 5 && ovo.y <= carro.y + 10) {
        if (ovo.x - ovo.raio < limiteEsquerdo && ovo.x > carro.x - 5) {
            if (Math.abs(ovo.velocidadeX) > 3.2) {
                ovo.velocidadeY = -4;
            } else {
                ovo.x = limiteEsquerdo + ovo.raio;
                ovo.velocidadeX *= -0.4;
            }
        }
        if (ovo.x + ovo.raio > limiteDireito && ovo.x < carro.x + carro.largura + 5) {
            if (Math.abs(ovo.velocidadeX) > 3.2) {
                ovo.velocidadeY = -4;
            } else {
                ovo.x = limiteDireito - ovo.raio;
                ovo.velocidadeX *= -0.4;
            }
        }
    }

    let emCimaDoCarro = ovo.x > carro.x && ovo.x < carro.x + carro.largura && ovo.y <= carro.y;

    if (emCimaDoCarro && ovo.velocidadeY >= 0) {
        let deslocamentoDoCentro = ovo.x - (carro.x + carro.largura / 2);
        let alturaInclinada = carro.y + Math.sin(carro.angulo) * deslocamentoDoCentro;
        ovo.y = alturaInclinada - ovo.raio;
        ovo.velocidadeY = 0;
    } else {
        ovo.velocidadeY += 0.5;
        ovo.y += ovo.velocidadeY;
    }

    if (ovo.y + ovo.raio >= alturaDoChao(ovo.x)) {
        jogoAcabou = true;
    }
}

function desenhar() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#4caf50";
    ctx.beginPath();
    ctx.moveTo(0, canvas.height);
    for (let x = 0; x <= canvas.width; x += 5) {
        ctx.lineTo(x, alturaDoChao(x));
    }
    ctx.lineTo(canvas.width, canvas.height);
    ctx.fill();

    ctx.strokeStyle = "#2e7d32";
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let x = 0; x <= canvas.width; x += 5) {
        if (x === 0) ctx.moveTo(x, alturaDoChao(x));
        else ctx.lineTo(x, alturaDoChao(x));
    }
    ctx.stroke();
    ctx.lineWidth = 1;

    ctx.save();
    ctx.translate(carro.x + carro.largura / 2, carro.y + carro.
      