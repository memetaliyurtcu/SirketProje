// Mapping from ISO 3166-1 alpha-2 to alpha-3 and Numeric
export const ISO_MAPPING: Record<string, { alpha3: string, numeric: string }> = {
  "AF": { alpha3: "AFG", numeric: "004" }, "AX": { alpha3: "ALA", numeric: "248" }, "AL": { alpha3: "ALB", numeric: "008" }, "DZ": { alpha3: "DZA", numeric: "012" },
  "AS": { alpha3: "ASM", numeric: "016" }, "AD": { alpha3: "AND", numeric: "020" }, "AO": { alpha3: "AGO", numeric: "024" }, "AI": { alpha3: "AIA", numeric: "660" },
  "AQ": { alpha3: "ATA", numeric: "010" }, "AG": { alpha3: "ATG", numeric: "028" }, "AR": { alpha3: "ARG", numeric: "032" }, "AM": { alpha3: "ARM", numeric: "051" },
  "AW": { alpha3: "ABW", numeric: "533" }, "AU": { alpha3: "AUS", numeric: "036" }, "AT": { alpha3: "AUT", numeric: "040" }, "AZ": { alpha3: "AZE", numeric: "031" },
  "BS": { alpha3: "BHS", numeric: "044" }, "BH": { alpha3: "BHR", numeric: "048" }, "BD": { alpha3: "BGD", numeric: "050" }, "BB": { alpha3: "BRB", numeric: "052" },
  "BY": { alpha3: "BLR", numeric: "112" }, "BE": { alpha3: "BEL", numeric: "056" }, "BZ": { alpha3: "BLZ", numeric: "084" }, "BJ": { alpha3: "BEN", numeric: "204" },
  "BM": { alpha3: "BMU", numeric: "060" }, "BT": { alpha3: "BTN", numeric: "064" }, "BO": { alpha3: "BOL", numeric: "068" }, "BQ": { alpha3: "BES", numeric: "535" },
  "BA": { alpha3: "BIH", numeric: "070" }, "BW": { alpha3: "BWA", numeric: "072" }, "BV": { alpha3: "BVT", numeric: "074" }, "BR": { alpha3: "BRA", numeric: "076" },
  "IO": { alpha3: "IOT", numeric: "086" }, "BN": { alpha3: "BRN", numeric: "096" }, "BG": { alpha3: "BGR", numeric: "100" }, "BF": { alpha3: "BFA", numeric: "854" },
  "BI": { alpha3: "BDI", numeric: "108" }, "CV": { alpha3: "CPV", numeric: "132" }, "KH": { alpha3: "KHM", numeric: "116" }, "CM": { alpha3: "CMR", numeric: "120" },
  "CA": { alpha3: "CAN", numeric: "124" }, "KY": { alpha3: "CYM", numeric: "136" }, "CF": { alpha3: "CAF", numeric: "140" }, "TD": { alpha3: "TCD", numeric: "148" },
  "CL": { alpha3: "CHL", numeric: "152" }, "CN": { alpha3: "CHN", numeric: "156" }, "CX": { alpha3: "CXR", numeric: "162" }, "CC": { alpha3: "CCK", numeric: "166" },
  "CO": { alpha3: "COL", numeric: "170" }, "KM": { alpha3: "COM", numeric: "174" }, "CD": { alpha3: "COD", numeric: "180" }, "CG": { alpha3: "COG", numeric: "178" },
  "CK": { alpha3: "COK", numeric: "184" }, "CR": { alpha3: "CRI", numeric: "188" }, "CI": { alpha3: "CIV", numeric: "384" }, "HR": { alpha3: "HRV", numeric: "191" },
  "CU": { alpha3: "CUB", numeric: "192" }, "CW": { alpha3: "CUW", numeric: "531" }, "CY": { alpha3: "CYP", numeric: "196" }, "CZ": { alpha3: "CZE", numeric: "203" },
  "DK": { alpha3: "DNK", numeric: "208" }, "DJ": { alpha3: "DJI", numeric: "262" }, "DM": { alpha3: "DMA", numeric: "212" }, "DO": { alpha3: "DOM", numeric: "214" },
  "EC": { alpha3: "ECU", numeric: "218" }, "EG": { alpha3: "EGY", numeric: "818" }, "SV": { alpha3: "SLV", numeric: "222" }, "GQ": { alpha3: "GNQ", numeric: "226" },
  "ER": { alpha3: "ERI", numeric: "232" }, "EE": { alpha3: "EST", numeric: "233" }, "SZ": { alpha3: "SWZ", numeric: "748" }, "ET": { alpha3: "ETH", numeric: "231" },
  "FK": { alpha3: "FLK", numeric: "238" }, "FO": { alpha3: "FRO", numeric: "234" }, "FJ": { alpha3: "FJI", numeric: "242" }, "FI": { alpha3: "FIN", numeric: "246" },
  "FR": { alpha3: "FRA", numeric: "250" }, "GF": { alpha3: "GUF", numeric: "254" }, "PF": { alpha3: "PYF", numeric: "258" }, "TF": { alpha3: "ATF", numeric: "260" },
  "GA": { alpha3: "GAB", numeric: "266" }, "GM": { alpha3: "GMB", numeric: "270" }, "GE": { alpha3: "GEO", numeric: "268" }, "DE": { alpha3: "DEU", numeric: "276" },
  "GH": { alpha3: "GHA", numeric: "288" }, "GI": { alpha3: "GIB", numeric: "292" }, "GR": { alpha3: "GRC", numeric: "300" }, "GL": { alpha3: "GRL", numeric: "304" },
  "GD": { alpha3: "GRD", numeric: "308" }, "GP": { alpha3: "GLP", numeric: "312" }, "GU": { alpha3: "GUM", numeric: "316" }, "GT": { alpha3: "GTM", numeric: "320" },
  "GG": { alpha3: "GGY", numeric: "831" }, "GN": { alpha3: "GIN", numeric: "324" }, "GW": { alpha3: "GNB", numeric: "624" }, "GY": { alpha3: "GUY", numeric: "328" },
  "HT": { alpha3: "HTI", numeric: "332" }, "HM": { alpha3: "HMD", numeric: "334" }, "VA": { alpha3: "VAT", numeric: "336" }, "HN": { alpha3: "HND", numeric: "340" },
  "HK": { alpha3: "HKG", numeric: "344" }, "HU": { alpha3: "HUN", numeric: "348" }, "IS": { alpha3: "ISL", numeric: "352" }, "IN": { alpha3: "IND", numeric: "356" },
  "ID": { alpha3: "IDN", numeric: "360" }, "IR": { alpha3: "IRN", numeric: "364" }, "IQ": { alpha3: "IRQ", numeric: "368" }, "IE": { alpha3: "IRL", numeric: "372" },
  "IM": { alpha3: "IMN", numeric: "833" }, "IL": { alpha3: "ISR", numeric: "376" }, "IT": { alpha3: "ITA", numeric: "380" }, "JM": { alpha3: "JAM", numeric: "388" },
  "JP": { alpha3: "JPN", numeric: "392" }, "JE": { alpha3: "JEY", numeric: "832" }, "JO": { alpha3: "JOR", numeric: "400" }, "KZ": { alpha3: "KAZ", numeric: "398" },
  "KE": { alpha3: "KEN", numeric: "404" }, "KI": { alpha3: "KIR", numeric: "296" }, "KP": { alpha3: "PRK", numeric: "408" }, "KR": { alpha3: "KOR", numeric: "410" },
  "KW": { alpha3: "KWT", numeric: "414" }, "KG": { alpha3: "KGZ", numeric: "417" }, "LA": { alpha3: "LAO", numeric: "418" }, "LV": { alpha3: "LVA", numeric: "428" },
  "LB": { alpha3: "LBN", numeric: "422" }, "LS": { alpha3: "LSO", numeric: "426" }, "LR": { alpha3: "LBR", numeric: "430" }, "LY": { alpha3: "LBY", numeric: "434" },
  "LI": { alpha3: "LIE", numeric: "438" }, "LT": { alpha3: "LTU", numeric: "440" }, "LU": { alpha3: "LUX", numeric: "442" }, "MO": { alpha3: "MAC", numeric: "446" },
  "MK": { alpha3: "MKD", numeric: "807" }, "MG": { alpha3: "MDG", numeric: "450" }, "MW": { alpha3: "MWI", numeric: "454" }, "MY": { alpha3: "MYS", numeric: "458" },
  "MV": { alpha3: "MDV", numeric: "462" }, "ML": { alpha3: "MLI", numeric: "466" }, "MT": { alpha3: "MLT", numeric: "470" }, "MH": { alpha3: "MHL", numeric: "584" },
  "MQ": { alpha3: "MTQ", numeric: "474" }, "MR": { alpha3: "MRT", numeric: "478" }, "MU": { alpha3: "MUS", numeric: "480" }, "YT": { alpha3: "MYT", numeric: "175" },
  "MX": { alpha3: "MEX", numeric: "484" }, "FM": { alpha3: "FSM", numeric: "583" }, "MD": { alpha3: "MDA", numeric: "498" }, "MC": { alpha3: "MCO", numeric: "492" },
  "MN": { alpha3: "MNG", numeric: "496" }, "ME": { alpha3: "MNE", numeric: "499" }, "MS": { alpha3: "MSR", numeric: "500" }, "MA": { alpha3: "MAR", numeric: "504" },
  "MZ": { alpha3: "MOZ", numeric: "508" }, "MM": { alpha3: "MMR", numeric: "104" }, "NA": { alpha3: "NAM", numeric: "516" }, "NR": { alpha3: "NRU", numeric: "520" },
  "NP": { alpha3: "NPL", numeric: "524" }, "NL": { alpha3: "NLD", numeric: "528" }, "NC": { alpha3: "NCL", numeric: "540" }, "NZ": { alpha3: "NZL", numeric: "554" },
  "NI": { alpha3: "NIC", numeric: "558" }, "NE": { alpha3: "NER", numeric: "562" }, "NG": { alpha3: "NGA", numeric: "566" }, "NU": { alpha3: "NIU", numeric: "570" },
  "NF": { alpha3: "NFK", numeric: "574" }, "MP": { alpha3: "MNP", numeric: "580" }, "NO": { alpha3: "NOR", numeric: "578" }, "OM": { alpha3: "OMN", numeric: "512" },
  "PK": { alpha3: "PAK", numeric: "586" }, "PW": { alpha3: "PLW", numeric: "585" }, "PS": { alpha3: "PSE", numeric: "275" }, "PA": { alpha3: "PAN", numeric: "591" },
  "PG": { alpha3: "PNG", numeric: "598" }, "PY": { alpha3: "PRY", numeric: "600" }, "PE": { alpha3: "PER", numeric: "604" }, "PH": { alpha3: "PHL", numeric: "608" },
  "PN": { alpha3: "PCN", numeric: "612" }, "PL": { alpha3: "POL", numeric: "616" }, "PT": { alpha3: "PRT", numeric: "620" }, "PR": { alpha3: "PRI", numeric: "630" },
  "QA": { alpha3: "QAT", numeric: "634" }, "RE": { alpha3: "REU", numeric: "638" }, "RO": { alpha3: "ROU", numeric: "642" }, "RU": { alpha3: "RUS", numeric: "643" },
  "RW": { alpha3: "RWA", numeric: "646" }, "BL": { alpha3: "BLM", numeric: "652" }, "SH": { alpha3: "SHN", numeric: "654" }, "KN": { alpha3: "KNA", numeric: "659" },
  "LC": { alpha3: "LCA", numeric: "662" }, "MF": { alpha3: "MAF", numeric: "663" }, "PM": { alpha3: "SPM", numeric: "666" }, "VC": { alpha3: "VCT", numeric: "670" },
  "WS": { alpha3: "WSM", numeric: "882" }, "SM": { alpha3: "SMR", numeric: "674" }, "ST": { alpha3: "STP", numeric: "678" }, "SA": { alpha3: "SAU", numeric: "682" },
  "SN": { alpha3: "SEN", numeric: "686" }, "RS": { alpha3: "SRB", numeric: "688" }, "SC": { alpha3: "SYC", numeric: "690" }, "SL": { alpha3: "SLE", numeric: "694" },
  "SG": { alpha3: "SGP", numeric: "702" }, "SX": { alpha3: "SXM", numeric: "534" }, "SK": { alpha3: "SVK", numeric: "703" }, "SI": { alpha3: "SVN", numeric: "705" },
  "SB": { alpha3: "SLB", numeric: "090" }, "SO": { alpha3: "SOM", numeric: "706" }, "ZA": { alpha3: "ZAF", numeric: "710" }, "GS": { alpha3: "SGS", numeric: "239" },
  "SS": { alpha3: "SSD", numeric: "728" }, "ES": { alpha3: "ESP", numeric: "724" }, "LK": { alpha3: "LKA", numeric: "144" }, "SD": { alpha3: "SDN", numeric: "729" },
  "SR": { alpha3: "SUR", numeric: "740" }, "SJ": { alpha3: "SJM", numeric: "744" }, "SE": { alpha3: "SWE", numeric: "752" }, "CH": { alpha3: "CHE", numeric: "756" },
  "SY": { alpha3: "SYR", numeric: "760" }, "TW": { alpha3: "TWN", numeric: "158" }, "TJ": { alpha3: "TJK", numeric: "762" }, "TZ": { alpha3: "TZA", numeric: "834" },
  "TH": { alpha3: "THA", numeric: "764" }, "TL": { alpha3: "TLS", numeric: "626" }, "TG": { alpha3: "TGO", numeric: "768" }, "TK": { alpha3: "TKL", numeric: "772" },
  "TO": { alpha3: "TON", numeric: "776" }, "TT": { alpha3: "TTO", numeric: "780" }, "TN": { alpha3: "TUN", numeric: "788" }, "TR": { alpha3: "TUR", numeric: "792" },
  "TM": { alpha3: "TKM", numeric: "795" }, "TC": { alpha3: "TCA", numeric: "796" }, "TV": { alpha3: "TUV", numeric: "798" }, "UG": { alpha3: "UGA", numeric: "800" },
  "UA": { alpha3: "UKR", numeric: "804" }, "AE": { alpha3: "ARE", numeric: "784" }, "GB": { alpha3: "GBR", numeric: "826" }, "US": { alpha3: "USA", numeric: "840" },
  "UM": { alpha3: "UMI", numeric: "581" }, "UY": { alpha3: "URY", numeric: "858" }, "UZ": { alpha3: "UZB", numeric: "860" }, "VU": { alpha3: "VUT", numeric: "548" },
  "VE": { alpha3: "VEN", numeric: "862" }, "VN": { alpha3: "VNM", numeric: "704" }, "VG": { alpha3: "VGB", numeric: "092" }, "VI": { alpha3: "VIR", numeric: "850" },
  "WF": { alpha3: "WLF", numeric: "876" }, "EH": { alpha3: "ESH", numeric: "732" }, "YE": { alpha3: "YEM", numeric: "887" }, "ZM": { alpha3: "ZMB", numeric: "894" },
  "ZW": { alpha3: "ZWE", numeric: "716" }
}

// Helper to get 3 letter code from 2 letter
export function getIsoAlpha3(code2: string): string | null {
  return ISO_MAPPING[code2.toUpperCase()]?.alpha3 || null
}

// Helper to get Numeric code from 2 letter
export function getIsoNumeric(code2: string): string | null {
  const code = ISO_MAPPING[code2.toUpperCase()]?.numeric
  // Padding is handled in the map above (3 chars usually)
  // Ensure we return strings like "840" or "004"
  // Some topojsons use numbers (840), some use strings ("840").
  // We should support both in consumers
  return code || null
}
