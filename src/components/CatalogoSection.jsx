import { useMemo, useState } from "react";

export default function CatalogoSection({
  produtos,
  onAdicionar,
  favoritos = [],
  onAlternarFavorito,
  onAbrirProduto,
}) {
  const [busca, setBusca] = useState("");
  const [categoria, setCategoria] = useState("Todas");
  const [avisoId, setAvisoId] = useState(null);

  const categorias = useMemo(
    () => ["Todas", ...new Set(produtos.map((produto) => produto.categoria))],
    [produtos],
  );

  const produtosFiltrados = produtos.filter((produto) => {
    const textoBusca = `${produto.nome} ${produto.categoria} ${produto.descricao}`
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
    const termo = busca
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();

    return (
      (categoria === "Todas" || produto.categoria === categoria) &&
      textoBusca.includes(termo)
    );
  });

  const adicionarProduto = (produto) => {
    onAdicionar(produto);
    setAvisoId(produto.id);
    window.setTimeout(() => setAvisoId(null), 1500);
  };

  return (
    <section className="secao-catalogo" id="catalogo">
      <header className="topo-pagina">
        <span className="tag-destaque">Hardware &amp; Periféricos</span>
        <h1>Catálogo Help-Tec</h1>
        <p>
          {produtos.length} produtos disponíveis. Pesquise ou filtre por
          categoria para encontrar um item.
        </p>
      </header>

      <div className="filtros-barra filtros-catalogo">
        <label className="sr-only" htmlFor="busca-catalogo">
          Buscar produtos
        </label>
        <input
          id="busca-catalogo"
          className="input-busca"
          type="search"
          placeholder="Buscar por nome, categoria ou descrição..."
          value={busca}
          onChange={(evento) => setBusca(evento.target.value)}
        />
        <label className="sr-only" htmlFor="categoria-catalogo">
          Filtrar por categoria
        </label>
        <select
          id="categoria-catalogo"
          className="input-busca"
          value={categoria}
          onChange={(evento) => setCategoria(evento.target.value)}
        >
          {categorias.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <span className="resultado-catalogo">
          {produtosFiltrados.length} resultado(s)
        </span>
      </div>

      {produtosFiltrados.length > 0 ? (
        <div className="grade-cards grade-produtos">
          {produtosFiltrados.map((produto) => (
            <article className="card card-produto" key={produto.id}>
              <button
                type="button"
                className="produto-link"
                onClick={() => onAbrirProduto(produto.id)}
                aria-label={`Ver detalhes de ${produto.nome}`}
              >
                <img
                  src={produto.imagem}
                  alt={produto.nome}
                  className="produto-imagem"
                  loading="lazy"
                  onError={(evento) => {
                    evento.currentTarget.onerror = null;
                    evento.currentTarget.src = produto.fallback || "/hp.png";
                  }}
                />
              </button>
              <span className="tag-destaque">{produto.categoria}</span>
              <h2>{produto.nome}</h2>
              <p>{produto.descricao}</p>
              <p className="preco-card">
                R$ {produto.preco.toFixed(2).replace(".", ",")}
              </p>
              {onAlternarFavorito && (
                <button
                  type="button"
                  className="btn-carrinho"
                  onClick={() => onAlternarFavorito(produto.id)}
                  aria-label={
                    favoritos.includes(produto.id)
                      ? `Remover ${produto.nome} dos favoritos`
                      : `Adicionar ${produto.nome} aos favoritos`
                  }
                  aria-pressed={favoritos.includes(produto.id)}
                >
                  {favoritos.includes(produto.id) ? "★ Favoritado" : "☆ Favoritar"}
                </button>
              )}
              <button
                type="button"
                className="btn-primario"
                onClick={() => adicionarProduto(produto)}
                aria-live="polite"
              >
                {avisoId === produto.id
                  ? "Adicionado ao carrinho!"
                  : "Adicionar ao carrinho"}
              </button>
            </article>
          ))}
        </div>
      ) : (
        <p className="card estado-vazio">
          Nenhum produto corresponde à busca. Tente outro termo ou categoria.
        </p>
      )}
    </section>
  );
}
