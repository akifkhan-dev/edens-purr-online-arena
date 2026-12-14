CREATE TABLE IF NOT EXISTS cottage_votes (
 plot UUID REFERENCES explore_houses(plot_id) ON DELETE CASCADE,
 visitor UUID REFERENCES player_profiles(user_id) ON DELETE CASCADE,
 week INTEGER NOT NULL,
 reaction TEXT NOT NULL,
 PRIMARY KEY(plot,visitor,week)
);
