import type { MoveRecord } from '../../shared/types';

export function MoveHistory({ history }: { history: MoveRecord[] }) {
  const rows = [];
  for (let index = 0; index < history.length; index += 2) {
    rows.push({
      number: index / 2 + 1,
      white: history[index],
      black: history[index + 1],
    });
  }

  return (
    <section className="panel move-history" aria-labelledby="move-history-title">
      <div className="panel-heading">
        <h2 id="move-history-title">Coups</h2>
        <span>{history.length}</span>
      </div>
      {rows.length === 0 ? (
        <p className="empty-state">Les coups apparaîtront ici.</p>
      ) : (
        <ol className="move-list">
          {rows.map((row) => (
            <li key={row.number}>
              <span>{row.number}.</span>
              <span>{row.white.san}</span>
              <span>{row.black?.san ?? ''}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
