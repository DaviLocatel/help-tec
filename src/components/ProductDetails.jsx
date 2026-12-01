export default function ProductDetails({ produto, onVoltar, onAdicionar }) {
  if (!produto) {
    return (
      <section className="secao-produto">
        <button type="button" className="btn-voltar" onClick={onVoltar} aria-label="Voltar ao catálogo">
          ← Voltar ao catálogo
        </button>
        <div className="card estado-vazio">
          <h1>Produto não encontrado</h1>
        </div>
      </section>
    );
  }

  return (
    <section className="secao-produto" id={`produto-${produto.id}`}>
      <button type="button" className="btn-voltar" onClick={onVoltar} aria-label="Voltar ao catálogo">
        ← Voltar ao catálogo
      </button>
      <div className="produto-detalhes card">
        <div className="produto-detalhes-imagem">
          <img
            src={produto.imagem}
            alt={produto.nome}
            onError={(evento) => {
              evento.currentTarget.onerror = null;
              evento.currentTarget.src = produto.fallback || "/hp.png";
            }}
          />
        </div>
        <div className="produto-detalhes-info">
          <span className="tag-destaque">{produto.categoria}</span>
          <h1>{produto.nome}</h1>
          <p>{produto.descricao}</p>
          <h2>Especificações</h2>
          <ul className="especificacoes-produto">
            {(produto.especificacoes || []).map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p className="produto-detalhes-preco">
            R$ {Number(produto.preco).toFixed(2).replace(".", ",")}
          </p>
          <button
            type="button"
            className="btn-primario"
            onClick={() => onAdicionar(produto)}
          >
            Adicionar ao carrinho
          </button>
        </div>
      </div>
    </section>
  );
}
