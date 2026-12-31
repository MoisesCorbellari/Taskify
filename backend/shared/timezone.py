from datetime import date, datetime
from zoneinfo import ZoneInfo

SAO_PAULO = ZoneInfo("America/Sao_Paulo")


def data_atual_sp() -> date:
    return datetime.now(SAO_PAULO).date()
