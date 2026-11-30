export default function EquipeSection({ membros }) {
  return (
    <section id="equipe">
      <header className="topo-pagina">
        <span className="tag-destaque">Time Help-Tec</span>
        <h1>Nossa Equipe</h1>
        <p>
          Conheça os integrantes e as áreas de atuação do projeto Help-Tec.
        </p>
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
            {membro.email && (
              <a className="email-equipe" href={`mailto:${membro.email}`}>
                {membro.email}
              </a>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
