export default function Hero({ onIrPara }) {
  const navegar = (evento, aba) => {
    evento.preventDefault();
    onIrPara(aba);
  };

  return (
    <section className="hero" id="inicio">
      <div className="hero-texto">
        <span className="tag-destaque">Bem-vindo</span>
        <h1>Tecnologia de Alta Performance &amp; Suporte Demonstrativo</h1>
        <p>
          Explore o catálogo de hardware, conheça quem desenvolveu o projeto e
          tire dúvidas locais com a Celeste demonstrativa.
        </p>
        <div className="acoes-linha">
          <a
            href="#catalogo"
            className="btn-hero"
            onClick={(evento) => navegar(evento, "catalogo")}
          >
            Abrir Catálogo Interativo
          </a>
          <a
            href="#equipe"
            className="btn-carrinho"
            onClick={(evento) => navegar(evento, "equipe")}
          >
            Sobre o Projeto
          </a>
          <a
            href="#suporte"
            className="btn-carrinho"
            onClick={(evento) => navegar(evento, "suporte")}
          >
            Falar com a Celeste
          </a>
        </div>
      </div>
      <div className="hero-imagem">
        <img src="/hp.png" alt="Identidade Visual Help-Tec" className="avatar-destaque" />
      </div>
    </section>
  );
}
