package dev.stagerush.concert;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "concerts")
public class Concert {
    @Id private Long id;
    private String title;
    private String artist;
    private boolean listed;
    private boolean demo;

    public boolean isDemo() { return demo; }

    protected Concert() {}

    public Long getId() { return id; }
    public String getTitle() { return title; }
    public String getArtist() { return artist; }
}
