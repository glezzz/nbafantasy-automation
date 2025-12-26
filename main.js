const cookie = 'espn_s2=AEBHHW8k2MdgIZxVKql2RNkpY%2FOg%2BydW4HaGEQmqWk8yLvPyFNXkUVXNhh26jL78IL3ygTfmOVDrzkoVjpC6hz%2BaAa2fnr%2Ff1FXNu%2BBCQuMnfdmiiXxQEz2LtPF2IT6G4%2BydJOMeNqyt7A3CDvgPkLc85vhInAspMHynso8OXDPpHLJ7yEXK2Nnc8YXoRCHbGAUEzcyAowuM3lVG63kkcQMdc%2FQMihYstNmIHS4XCZCVbJ62h%2BICZuJzQMjRs9S5FU1YbXKLK7WCmmUx2oo8y6kKpJLhlHKJnLz6vIZmbiwcPXBFKmweDU21BcXEtNjpnqs%3D'

const apiKey = '74a48bf2ed8a4975b4f025a8187ccbd4  '
const gamesUrl = `https://api.sportsdata.io/v3/nba/scores/json/Games/%7B2026%7D?key=${apiKey}`;
const depthUrl = `https://api.sportsdata.io/v3/nba/scores/json/DepthCharts?key=${apiKey}`;
const playerStatsUrl = `https://api.sportsdata.io/v3/nba/stats/json/PlayerSeasonStats/2026?key=${apiKey}`;

async function getAllGames() {
    try {
        const res = await fetch(gamesUrl);
        if (!res.ok) {
            throw new Error(`Response status: ${res.status}`);
        }

        const result = await res.json();
        return result;
    } catch (err) {
        console.error(err.message);
    }
}

async function getDepthCharts() {
    try {
        const res = await fetch(depthUrl);
        if (!res.ok) {
            throw new Error(`Response status: ${res.status}`);
        }

        const result = await res.json();
        console.log("depthCharts=", result);
        return result;
    } catch (err) {
        console.error(err.message);
    }
}

async function getPlayerSeasonStatsByTeam(team) {
    try {
        const res = await fetch(`https://api.sportsdata.io/v3/nba/stats/json/PlayerSeasonStatsByTeam/2026/${team}?key=${apiKey}`);
        if (!res.ok) {
            throw new Error(`Response status: ${res.status}`);
        }

        const result = await res.json();
        return result;
    } catch (err) {
        console.error(err.message);
    }
}

// modify days because we want mext matchup
async function showUpcomingGames(days = null) {
    const games = await getAllGames();
    if (!Array.isArray(games)) return;

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const parseGameDate = (game) => {
        const dateStr = game.DateTime ?? game.Day ?? game.Date ?? game.GameDate ?? game.date;
        if (!dateStr) return null;
        const d = new Date(dateStr);
        return isNaN(d) ? null : d;
    };

    let list = games
        .map(g => ({ game: g, date: parseGameDate(g) }))
        .filter(x => x.date && x.date >= startOfToday);

    // If days is provided (not null/undefined), limit to that many days from today.
    if (days != null) {
        const n = Number(days);
        if (!Number.isNaN(n) && n >= 0) {
            const endDate = new Date(startOfToday);
            endDate.setDate(endDate.getDate() + n);
            // include games with date < endDate (days = 1 => only today)
            list = list.filter(x => x.date < endDate);
        }
    }

    const upcoming = list
        .sort((a, b) => a.date - b.date)
        .map(x => x.game);

    return upcoming;
}

let nexDays = 7
async function getDateAndTeams() {
    const games = await showUpcomingGames(nexDays);
    if (!Array.isArray(games)) return [];

    return games.map(g => {
        const dateRaw = g.DateTime ?? g.Day ?? g.Date ?? g.GameDate ?? g.date ?? null;
        const date = dateRaw ? new Date(dateRaw).toISOString() : null;

        const home =
            // g.HomeTeamID ??
            g.HomeTeam ??
            g.Home ??
            g.homeTeam ??
            g.home ??
            g.HomeTeamName ??
            g.HomeTeamFullName ??
            null;

        const away =
            // g.AwayTeamID ??
            g.AwayTeam ??
            g.Away ??
            g.awayTeam ??
            g.away ??
            g.AwayTeamName ??
            g.AwayTeamFullName ??
            null;

        return { date, teams: { home, away } };
    });
}

getDateAndTeams()
    .then(list => console.log('Date and teams only:', list))
    .catch(err => console.error(err));

async function teamsWithMostGamesThisWeek() {
    // "7" here means: today through (but not including) today+7
    const upcomingWeekGames = await showUpcomingGames(nexDays);

    if (!Array.isArray(upcomingWeekGames)) return [];

    const counts = countGamesByTeam(upcomingWeekGames);

    const max = counts[0]?.games ?? 0;
    const leaders = counts.filter(x => x.games === max);

    console.log("Teams with most games this week:", leaders);
    return { leaders, counts };
}

function countGamesByTeam(games) {
    const teams = new Map();

    for (const g of games) {
        const home = {
            id: g.HomeTeamID ?? g.HomeTeamId ?? g.homeTeamId,
            name: g.HomeTeam ?? g.HomeTeamName ?? g.homeTeam
        };

        const away = {
            id: g.AwayTeamID ?? g.AwayTeamId ?? g.awayTeamId,
            name: g.AwayTeam ?? g.AwayTeamName ?? g.awayTeam
        };

        for (const t of [home, away]) {
            if (!t.id) continue;

            if (!teams.has(t.id)) {
                teams.set(t.id, {
                    teamId: t.id,
                    name: t.name,
                    games: 1
                });
            } else {
                teams.get(t.id).games++;
            }
        }
    }

    return [...teams.values()].sort((a, b) => b.games - a.games);
}

async function getStatsForUpcoming() {
    let teams = await teamsWithMostGamesThisWeek();
    let teamsNames = teams.leaders.map(t => t.name);
    let stats;
    for (let team of teamsNames) {
        stats = await getPlayerSeasonStatsByTeam(team);
        console.log(`Stats for team ${team}:`, stats);
    }
}

getStatsForUpcoming()


