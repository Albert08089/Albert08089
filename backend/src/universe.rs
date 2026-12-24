#[derive(Clone, Copy, Debug)]
pub struct Ticker {
    pub symbol: &'static str,
    pub name: &'static str,
    pub sector: &'static str,
}

pub const UNIVERSE: &[Ticker] = &[
    Ticker { symbol: "NVDA", name: "NVIDIA Corporation", sector: "Semiconductors" },
    Ticker { symbol: "AMD", name: "Advanced Micro Devices", sector: "Semiconductors" },
    Ticker { symbol: "AVGO", name: "Broadcom Inc.", sector: "Semiconductors" },
    Ticker { symbol: "TSM", name: "Taiwan Semiconductor", sector: "Semiconductors" },
    Ticker { symbol: "ASML", name: "ASML Holding", sector: "Semiconductors" },
    Ticker { symbol: "ARM", name: "Arm Holdings", sector: "Semiconductors" },
    Ticker { symbol: "MU", name: "Micron Technology", sector: "Semiconductors" },
    Ticker { symbol: "AMAT", name: "Applied Materials", sector: "Semiconductors" },
    Ticker { symbol: "INTC", name: "Intel Corporation", sector: "Semiconductors" },
    Ticker { symbol: "QCOM", name: "Qualcomm Inc.", sector: "Semiconductors" },
    Ticker { symbol: "SMCI", name: "Super Micro Computer", sector: "AI Infrastructure" },
    Ticker { symbol: "AAPL", name: "Apple Inc.", sector: "Consumer Tech" },
    Ticker { symbol: "MSFT", name: "Microsoft Corporation", sector: "Software" },
    Ticker { symbol: "GOOGL", name: "Alphabet Inc.", sector: "Internet" },
    Ticker { symbol: "AMZN", name: "Amazon.com Inc.", sector: "Cloud / Commerce" },
    Ticker { symbol: "META", name: "Meta Platforms", sector: "Internet" },
    Ticker { symbol: "TSLA", name: "Tesla Inc.", sector: "EV / AI" },
    Ticker { symbol: "ORCL", name: "Oracle Corporation", sector: "Software" },
    Ticker { symbol: "CRM", name: "Salesforce Inc.", sector: "Software" },
    Ticker { symbol: "ADBE", name: "Adobe Inc.", sector: "Software" },
    Ticker { symbol: "NFLX", name: "Netflix Inc.", sector: "Media" },
    Ticker { symbol: "PLTR", name: "Palantir Technologies", sector: "AI Software" },
    Ticker { symbol: "SNOW", name: "Snowflake Inc.", sector: "Cloud" },
    Ticker { symbol: "NOW", name: "ServiceNow Inc.", sector: "Software" },
    Ticker { symbol: "IBM", name: "International Business Machines", sector: "Software" },
];

pub fn normalize_symbol(raw: &str) -> Option<String> {
    let symbol = raw.trim().to_ascii_uppercase();
    if symbol.is_empty() || symbol.len() > 12 {
        return None;
    }
    if !symbol
        .chars()
        .all(|ch| ch.is_ascii_uppercase() || ch.is_ascii_digit() || ch == '.' || ch == '-')
    {
        return None;
    }
    Some(symbol)
}

pub fn lookup(symbol: &str) -> Option<&'static Ticker> {
    UNIVERSE.iter().find(|ticker| ticker.symbol == symbol)
}

pub fn is_tracked(symbol: &str) -> bool {
    lookup(symbol).is_some()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn accepts_known_symbol_shapes() {
        assert_eq!(normalize_symbol(" nvda ").as_deref(), Some("NVDA"));
        assert_eq!(normalize_symbol("BRK.B").as_deref(), Some("BRK.B"));
        assert_eq!(normalize_symbol("005930.KS").as_deref(), Some("005930.KS"));
    }

    #[test]
    fn rejects_unsafe_symbols() {
        assert!(normalize_symbol("../etc").is_none());
        assert!(normalize_symbol("NVDA;DROP").is_none());
        assert!(normalize_symbol("").is_none());
        assert!(normalize_symbol("TOOLONGSYMBOLX").is_none());
    }

    #[test]
    fn tracks_requested_examples() {
        for symbol in ["NVDA", "AAPL", "MSFT", "GOOGL", "AMZN", "META", "TSLA", "AMD", "AVGO", "TSM"] {
            assert!(is_tracked(symbol), "{symbol} should be tracked");
        }
    }
}
