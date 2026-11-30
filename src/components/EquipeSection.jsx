export default function EquipeSection({ membros }) {
  return (
    <section id="equipe">
      <header className="topo-pagina">
        <span className="tag-destaque">Projeto individual</span>
        <h1>Desenvolvedor</h1>
        <p>Conheça quem desenvolveu o projeto Help-Tec.</p>
      </header>

      <div className="grade-cards grade-equipe">
        {membros.map((membro) => (
          <article className="card card-equipe" key={membro.id}>
            <div
              className="avatar-equipe"
              aria-label={`Avatar de ${membro.nome}`}
            >
              {membro.avatar ? (
                <img src={membro.avatar} alt="" loading="lazy" />
              ) : (
                membro.iniciais
              )}
            </div>
            <h2>{membro.nome}</h2>
            <span className="tag-destaque">{membro.cargo}</span>
            <p>{membro.descricao}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
