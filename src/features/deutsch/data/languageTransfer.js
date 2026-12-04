// Language Transfer's Complete German, by Mihalis Eleftheriou. The audio is
// free on their own channels; DeutschFuchs only links to and embeds it from
// there (the official SoundCloud playlist and YouTube playlist), never
// copies it. The course is unfinished: 50 tracks have been published, and
// the SoundCloud playlist holds them in order, Track 01 to Track 50.
// https://www.languagetransfer.org/courses#german

export const LT_TRACKS = 50;

export const LT = {
  course: "Complete German",
  teacher: "Mihalis Eleftheriou",
  home: "https://www.languagetransfer.org/courses#german",
  app: "https://www.languagetransfer.org/app",
  soundcloudPage: "https://soundcloud.com/languagetransfer/sets/complete-german-more-on-the",
  youtubePlaylist: "https://www.youtube.com/playlist?list=PLeA5t3dWTWvtU5nXIBbV1F_dy9VIyGDWb",
};

/** The SoundCloud player for the playlist, opened at a track (1-based). */
export function soundcloudEmbed(track, color = "ffcc33") {
  const params = new URLSearchParams({
    url: LT.soundcloudPage,
    color: `#${color}`,
    auto_play: "false",
    hide_related: "true",
    show_comments: "false",
    show_user: "true",
    show_reposts: "false",
    show_teaser: "false",
    visual: "false",
    start_track: String(Math.max(0, track - 1)),
  });
  return `https://w.soundcloud.com/player/?${params}`;
}
