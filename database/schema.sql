CREATE DATABASE IF NOT EXISTS voteeasy;
USE voteeasy;

CREATE TABLE IF NOT EXISTS admins (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS candidates (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    party VARCHAR(100) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS voters (
    id INT AUTO_INCREMENT PRIMARY KEY,
    voter_id VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    has_voted BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS votes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    voter_id VARCHAR(50) NOT NULL,
    candidate_id INT NOT NULL,
    voted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (voter_id) REFERENCES voters(voter_id) ON UPDATE CASCADE,
    FOREIGN KEY (candidate_id) REFERENCES candidates(id)     
);

CREATE TABLE IF NOT EXISTS election (
    id INT AUTO_INCREMENT PRIMARY KEY,
    status ENUM('NOT_STARTED', 'ACTIVE', 'ENDED') DEFAULT 'NOT_STARTED',
    started_at TIMESTAMP NULL,
    ended_at TIMESTAMP NULL
);

CREATE TABLE IF NOT EXISTS past_elections (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(150) NOT NULL,
    total_votes INT NOT NULL DEFAULT 0,
    total_registered_voters INT NOT NULL DEFAULT 0,
    winner_name VARCHAR(100) NULL,
    winner_party VARCHAR(100) NULL,
    started_at TIMESTAMP NULL,
    ended_at TIMESTAMP NULL,
    archived_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS past_election_results (
    id INT AUTO_INCREMENT PRIMARY KEY,
    election_history_id INT NOT NULL,
    candidate_name VARCHAR(100) NOT NULL,
    candidate_party VARCHAR(100) NOT NULL,
    vote_count INT NOT NULL DEFAULT 0,
    FOREIGN KEY (election_history_id) REFERENCES past_elections(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS past_election_voters (
    id INT AUTO_INCREMENT PRIMARY KEY,
    election_history_id INT NOT NULL,
    voter_id VARCHAR(50) NOT NULL,
    voter_name VARCHAR(100) NOT NULL,
    voted_at TIMESTAMP NULL,
    FOREIGN KEY (election_history_id) REFERENCES past_elections(id) ON DELETE CASCADE
);

-- Insert default election row
INSERT INTO election (status) VALUES ('NOT_STARTED');
