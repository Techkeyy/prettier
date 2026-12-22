<template>
          <Calendar
            v-model="model"
            :month="month"
            :dow="(days.Tuesday | days.Thursday | days.Friday)"
        />
  </template>