import Icon from "../icons";
import PageHeading from "../page-heading";
import { readings, referenceDay, repoUrl } from "../dashboard-data";
import { dayKey, formatDay, localTime } from "../telemetry";

export const metadata = { title: "Automação — Repo Pulse" };

const latestDay = readings.filter((reading) => dayKey(reading.collectedAt) === referenceDay);

export default function AutomationPage() {
  return (
    <>
      <PageHeading title="Automação" />
      <section className="panel schedule-panel" aria-labelledby="schedule-title">
        <div className="panel-head">
          <h2 id="schedule-title">
            <Icon name="calendar" />
            Agenda de coleta
          </h2>
          <span className="schedule-date">
            {formatDay(referenceDay)} · {latestDay.length} {latestDay.length === 1 ? "leitura" : "leituras"}
          </span>
        </div>
        <p>
          A meta varia de 12 a 20 leituras por dia. As sessões começam a partir das 08h11,
          13h37, 18h19 e 20h43 de São Paulo. Dentro de cada sessão, o intervalo sorteado é de 1 a 3 minutos.
        </p>
        {latestDay.length > 0 && (
          <div className="slots" role="list" aria-label="Horários reais das leituras do dia">
            {latestDay.map((reading) => (
              <div key={reading.collectedAt} role="listitem">
                <strong>
                  <time dateTime={reading.collectedAt}>{localTime.format(new Date(reading.collectedAt))}</time>
                </strong>
                <span className="done"><i />Registrada</span>
              </div>
            ))}
          </div>
        )}
        <div className="schedule-note">
          <Icon name="bot" size={15} />
          <span>O github-actions[bot] registra as coletas com a marca [bot].</span>
          {repoUrl && (
            <a href={repoUrl + "/actions/workflows/collect-metrics.yml"}>
              Execuções da coleta <Icon name="arrow" size={12} />
            </a>
          )}
        </div>
      </section>
      <section className="panel schedule-panel" aria-labelledby="archive-title">
        <div className="panel-head">
          <h2 id="archive-title">
            <Icon name="branch" />
            Arquivo mensal
          </h2>
        </div>
        <p>
          Todos os dias às 22h17 de São Paulo, a automação registra o estado da <code>main</code> na
          branch <code>mensal/AAAA-MM</code>.
        </p>
        {repoUrl && (
          <div className="schedule-note">
            <a href={repoUrl + "/actions/workflows/archive-month.yml"}>
              Execuções do arquivo mensal <Icon name="arrow" size={12} />
            </a>
          </div>
        )}
      </section>
    </>
  );
}
