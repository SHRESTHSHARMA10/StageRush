package dev.stagerush.concert;

import org.springframework.data.repository.Repository;
import java.util.List;
import java.util.Optional;

interface ConcertRepository extends Repository<Concert, Long> {
    List<Concert> findByListedTrueOrderByTitleAsc();
    Optional<Concert> findByIdAndListedTrue(long id);
}
