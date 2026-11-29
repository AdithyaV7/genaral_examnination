<?php

use Illuminate\Support\Facades\Schedule;

Schedule::command('integrity:verify-audit-chain')
    ->hourly()
    ->onFailure(function () {
        logger()->critical('Audit chain verification failed.');
    });
