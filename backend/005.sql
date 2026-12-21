BEGIN;
CREATE TABLE plans (
 student_id uuid REFERENCES students ON DELETE CASCADE,
 programme text CHECK(programme IN ('delta-cs','river-econ','river-lit')),
 saved boolean NOT NULL,
 tasks smallint NOT NULL CHECK(tasks BETWEEN 0 AND 7),
 lead smallint NOT NULL CHECK(lead IN (-1,0,1,5,10)),
 revision integer NOT NULL DEFAULT 1,
 PRIMARY KEY(student_id,programme)
);
GRANT SELECT,INSERT,UPDATE(saved,tasks,lead,revision) ON plans TO probesh_api;
COMMIT;
