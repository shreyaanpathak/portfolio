// Everything the cinematic needs to know about the real website lives here.
// Change the site freely: the fragments that flash during the rabbit's fall are copied from it live.
window.INTRO_CONFIG = {
  // The real portfolio. Must be on the same origin as the intro so it can be read.
  siteUrl: "../main/",

  // Where the pills lead.
  enterUrl: "../main/",
  simulationUrl: "../simulation/", // the blue pill: stay in the comfortable world (a work in progress)

  // Which parts of the site flash up during the fall. Mark anything on the site with
  // data-intro-fragment and only those are used; otherwise these selectors are tried in order.
  fragmentSelectors: ["nav", "h1", "h2", ".card", ".panel", "footer"],
  maxFragments: 12,

  // How long to let the site's own scripts build the page before copying from it (ms).
  settleMs: 1200,

  // The query plan's steps in plain words about me, shown under each step of the tree: by the table a step reads,
  // and for the steps that combine or order them ({} is what a join adds: the words of its last input).
  planSays: {
    profiles: "Finding me",
    projects: "My projects",
    project_skills: "What each one used",
    skills: "My skills",
    join: "Adding {}",
    Sort: "Putting my projects in order",
    GroupAggregate: "Me, in one row",
  },
};
