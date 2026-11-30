const canvas = document.getElementById("telaJogo");
const ctx = canvas.getContext("2d"); // Nosso "pincel" para desenhar
const textoDistancia = document.getElementById("distancia");

// Configurações iniciais (nossas caixinhas de informação)
let jogoAcabou = false;
let distancia = 0;

let carro = {
    x: 150,
    y: 300,
    largura: 100,
    altura: 40,
    velocidade: 0
};

let ovo = {
    x: 200,
    y: 280,
    raio: 15,
    velocidadeX: 0,
    velocidadeY: 0
};

// Guarda quais teclas estão apertadas no momento
let teclas = {};
window.addEventListener("keydown", (e) => teclas[e.key] = true);
window.addEventListener("keyup", (e) => teclas[e.key] = false);

// Função que calcula a altura das lombadas (obstáculos) no chão
function alturaDoChao(posicaoX) {
    // Cria ondas suaves usando matemática (seno) para parecerem morros
    let morro = Math.sin((posicaoX + distancia) * 0.015) * 35;
    return 330 + morro;
}

function atualizar() {
    if (jogoAcabou) return;

    // 1. Controlar a velocidade do carro com as setas
    if (teclas["ArrowRight"]) {
        carro.velocidade += 0.3; // Acelera
    } else if (teclas["ArrowLeft"]) {
        carro.velocidade -= 0.3; // Freia ou dá ré
    } else {
        carro.velocidade *= 0.95; // Atrito: o carro vai parando aos poucos
    }

    // Limita a velocidade máxima
    if (carro.velocidade > 8) carro.velocidade = 8;
    if (carro.velocidade < -5) carro.velocidade = -5;

    // Faz o cenário andar e soma a distância
    distancia += carro.velocidade;
    if (distancia < 0) distancia = 0;
    textoDistancia.innerText = Math.floor(distancia / 10);

    // 2. Posiciona o carro em cima do morro
    carro.y = alturaDoChao(carro.x + carro.largura / 2) - carro.altura;

    // 3. Física do Ovo (Inércia e Gravidade)
    // Se o carro acelera, o ovo tende a ficar para trás!
    ovo.velocidadeX -= carro.velocidade * 0.04;
    ovo.velocidadeX *= 0.92; // Atrito da caçamba do carro
    ovo.x += ovo.velocidadeX;

    // Mantém o ovo apoiado na caçamba do carro enquanto estiver dentro dela
    let dentroDoCarro = ovo.x > carro.x && ovo.x < carro.x + carro.largura;

    if (dentroDoCarro) {
        ovo.y = carro.y - ovo.raio;
        ovo.velocidadeY = 0;
    } else {
        // Se saiu do carro, a gravidade puxa o ovo para baixo!
        ovo.velocidadeY += 0.5;
        ovo.y += ovo.velocidadeY;
    }

    // 4. Verifica se o ovo bateu no chão (Game Over)
    if (ovo.y + ovo.raio >= alturaDoChao(ovo.x)) {
        jogoAcabou = true;
    }
}

function desenhar() {
    // Limpa a tela antes de desenhar o próximo quadro
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Desenha o chão com obstáculos (morros)
    ctx.fillStyle = "#4caf50"; // Verde grama
    ctx.beginPath();
    ctx.moveTo(0, canvas.height);
    for (let x = 0; x <= canvas.width; x += 10) {
        ctx.lineTo(x, alturaDoChao(x));
    }
    ctx.lineTo(canvas.width, canvas.height);
    ctx.fill();

    // Desenha o Carro (retângulo vermelho)
    ctx.fillStyle = "#e53935";
    ctx.fillRect(carro.x, carro.y, carro.largura, carro.altura);

    // Desenha as duas rodas do carro
    ctx.fillStyle = "#212121";
    ctx.beginPath();
    ctx.arc(carro.x + 20, carro.y + carro.altura, 12, 0, Math.PI * 2);
    ctx.arc(carro.x + carro.largura - 20, carro.y + carro.altura, 12, 0, Math.PI * 2);
    ctx.fill();

    // Desenha o Ovo (círculo branco/amarelado)
    ctx.fillStyle = "#fff9c4";
    ctx.beginPath();
    ctx.ellipse(ovo.x, ovo.y, ovo.raio - 3, ovo.raio, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fbc02d";
    ctx.stroke();

    // Mensagem de fim de jogo
    if (jogoAcabou) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "white";
        ctx.font = "bold 36px Arial";
        ctx.textAlign = "center";
        ctx.fillText("💥 O ovo quebrou!", canvas.width / 2, canvas.height / 2);
    }
}

// Loop principal: repete atualizar e desenhar sem parar
function loopDoJogo() {
    atualizar();
    desenhar();
    requestAnimationFrame(loopDoJogo);
}

function reiniciarJogo() {
    jogoAcabou = false;
    distancia = 0;
    carro.velocidade = 0;
    ovo.x = carro.x + 50;
    ovo.y = carro.y - ovo.raio;
    ovo.velocidadeX = 0;
    ovo.velocidadeY = 0;
}

// Inicia o jogo!
loopDoJogo();