import java.nio.file.Files;
import java.nio.file.Path;
import org.omg.sysml.interactive.SysMLInteractive;

/** Static checks with the standalone parser, validator and libraries from the SysML Pilot. */
public class CheckExamples {
    public static void main(String[] args) throws Exception {
        var tool = SysMLInteractive.createInstance();
        tool.loadLibrary(Path.of(args[0]).toAbsolutePath().toString());
        // Replace the entire resource on each parse to isolate identically named packages.
        tool.next(SysMLInteractive.SYSML_EXTENSION);
        int failures = 0;
        for (int i = 1; i < args.length; i++) {
            var path = Path.of(args[i]);
            tool.parse(Files.readString(path));
            var errors = tool.getResource().getErrors();
            var issues = tool.validate();
            if (errors.isEmpty() && issues.isEmpty()) continue;
            failures++;
            for (var error : errors) {
                System.err.printf("%s:%d:%d %s%n", path.getFileName(), error.getLine(),
                                  error.getColumn(), error.getMessage());
            }
            for (var issue : issues) {
                System.err.printf("%s:%d:%d %s %s%n", path.getFileName(), issue.getLineNumber(),
                                  issue.getColumn(), issue.getSeverity(), issue.getMessage());
            }
        }
        // Check that a missing type from a previous resource cannot resolve by accident.
        tool.parse("package Probe { part sample : FleetSketch::Motor; }");
        if (tool.validate().stream().noneMatch(issue -> issue.getMessage().contains("FleetSketch"))) {
            throw new IllegalStateException("Expected an unresolved name in the isolation check");
        }
        if (failures > 0) throw new IllegalStateException(failures + " invalid SysML listings");
        System.out.println((args.length - 1) + " SysML files validated individually, zero diagnostics");
    }
}
