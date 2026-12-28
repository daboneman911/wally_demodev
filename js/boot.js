// Wally Dashboard -- Boot: runs init() on DOMContentLoaded.
// Loaded as a classic script from index.html; all files share one global scope.

    // -- Boot: wrapped in DOMContentLoaded for reliable cross-browser execution --
    // Guarantees full DOM is parsed before init() runs, regardless of CDN timing.
    document.addEventListener('DOMContentLoaded', function() {
        try{
            init();
            htLoadState();
            dayTick();                       // after htLoadState: it may end or start a shift
            htSyncDOPButtons();
            reportLoadIssues();
        }catch(err){
            showRecoveryScreen(err);
        }
    });
